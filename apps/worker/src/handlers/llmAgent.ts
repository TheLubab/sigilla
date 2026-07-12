import { Transaction } from "@mysten/sui/transactions";
import OpenAI from "openai";
import { loadAgentSigner } from "@sigil/custody";
import type { LlmAgentNodeConfig, LlmModelId, PermitPolicies } from "@sigil/db";
import { TESTNET_COIN_TYPES, TESTNET_POOLS } from "@sigil/sdk";

import type { RunContext } from "../context";
import { db } from "../db";
import { masterKey } from "../custody";
import { env } from "../env";
import { suiClient } from "../sui";
import { assertPermitActive, type ActiveRunContext } from "./_assert";
import { OnChainTxError } from "./errors";
import type { HandlerResult } from "./strategyAgent";

// Schema model alias → OpenRouter route. `primary` is a free-tier slug;
// `fallback` is the paid slug we retry once with when the free tier 404s
// (retired) or 429s (rate-limited). Free model ids rotate often — verify at
// https://openrouter.ai/models?fmt=table&q=free and keep `fallback` pointing
// at the stable paid slug so a tick never dies just because free is down.
type ModelRoute = { primary: string; fallback?: string };

// Stable, cheap, tool-capable models (prices per 1M tokens, in/out). All are
// paid — no `:free` slug needed, so `fallback` is unused for now but kept for
// when a free-tier model is reintroduced.
const MODEL_MAP: Record<LlmModelId, ModelRoute> = {
  "gemini-2.5-flash-lite": { primary: "google/gemini-2.5-flash-lite" }, // $0.10/$0.40
  "gemini-2.5-flash": { primary: "google/gemini-2.5-flash" }, // $0.30/$2.50
  "deepseek-v3.2": { primary: "deepseek/deepseek-v3.2" }, // $0.23/$0.34
  "gpt-4.1-mini": { primary: "openai/gpt-4.1-mini" }, // $0.40/$1.60
};

/** OpenRouter 404 (model gone) / 429 (rate-limited) are worth a paid retry. */
function isModelUnavailable(err: unknown): boolean {
  const status = (err as { status?: number } | null)?.status;
  return status === 404 || status === 429;
}

let cachedClient: OpenAI | null = null;
function getOpenRouter(): OpenAI {
  if (cachedClient) return cachedClient;
  if (!env.OPENROUTER_API_KEY) throw new Error("OPENROUTER_API_KEY is not set");
  cachedClient = new OpenAI({
    apiKey: env.OPENROUTER_API_KEY,
    baseURL: "https://openrouter.ai/api/v1",
    defaultHeaders: {
      "HTTP-Referer": "https://github.com/TheLubab/Sigil",
      "X-Title": "Sigil",
    },
  });
  return cachedClient;
}

// ─── Coin / pool labelling ───────────────────────────────────────────────────

// type → symbol, so we can label raw coin types in prompts/limits.
const COIN_SYMBOL: Record<string, string> = Object.fromEntries(
  Object.entries(TESTNET_COIN_TYPES).map(([sym, type]) => [type, sym]),
);

// ─── Budget surface for the model ─────────────────────────────────────────────

// The Move adapters reject any call that exceeds the permit's per-tx caps
// (e.g. deepbook_swap_adapter aborts with EOverPerTxCoin = 3). The model can
// only respect a cap it knows about, so we spell every limit out in raw u64 —
// the same units the tools take — and include live balances so it never asks
// for more than the agency holds.
function describeLimits(
  p: PermitPolicies,
  balances: Record<string, string>,
): string {
  const lines: string[] = [];

  // Identify coins/pools by the SAME short tokens the tool enums use, so the
  // model passes them back verbatim instead of inventing a raw id.
  if (p.coinAdapter && Object.keys(p.coinAdapter.coins).length > 0) {
    lines.push("take_coin (raw u64 per call):");
    for (const [type, c] of Object.entries(p.coinAdapter.coins)) {
      lines.push(`  • ${coinSymbol(type)}: max ${c.perTxMax} per call`);
    }
  }

  if (p.deepbookSwap && Object.keys(p.deepbookSwap.pools).length > 0) {
    const s = p.deepbookSwap;
    lines.push("swap (raw u64; amount_in must satisfy BOTH caps below):");
    for (const [poolId, pol] of Object.entries(s.pools)) {
      const cap = pol.maxInPerTx === "0" ? "no per-pool cap" : `max ${pol.maxInPerTx}`;
      lines.push(`  • pool ${poolKey(poolId)}: ${cap} input per swap`);
    }
    for (const [type, b] of Object.entries(s.coinBudgets)) {
      lines.push(`  • input coin ${coinSymbol(type)}: max ${b.perTxMax} per swap`);
    }
    if (s.maxDeepFeePerTx) {
      lines.push(`  • max DEEP fee per swap: ${s.maxDeepFeePerTx}`);
    }
  }

  const heldCoins = Object.entries(balances).filter(([, v]) => v && v !== "0");
  if (heldCoins.length > 0) {
    lines.push("Current agency balances (raw u64 — never ask for more):");
    for (const [type, bal] of heldCoins) {
      lines.push(`  • ${coinSymbol(type)}: ${bal}`);
    }
  }

  return lines.length > 0
    ? `Your on-chain limits this tick. Every amount is a raw u64 in smallest units; a request over any cap is rejected on-chain and wastes the tick:\n${lines.join("\n")}`
    : "";
}

// ─── Permit → tool surface derivation ────────────────────────────────────────

function toolsForPolicies(
  p: PermitPolicies,
): OpenAI.Chat.Completions.ChatCompletionTool[] {
  const tools: OpenAI.Chat.Completions.ChatCompletionTool[] = [];

  if (p.coinAdapter && Object.keys(p.coinAdapter.coins).length > 0) {
    tools.push({
      type: "function",
      function: {
        name: "take_coin",
        description:
          "Withdraw coins from the agency into the agent's hot wallet, scoped to the permit's coin policy.",
        parameters: {
          type: "object",
          properties: {
            coin_type: {
              type: "string",
              // Short symbols (e.g. "SUI") not raw 0x… types — small models
              // can't reliably echo a 66-char id. Resolved back server-side.
              enum: Object.keys(p.coinAdapter.coins).map(coinSymbol),
            },
            amount: {
              type: "string",
              description:
                "Raw u64 amount in smallest units. Must not exceed this coin's per-call cap listed in your limits.",
            },
          },
          required: ["coin_type", "amount"],
        },
      },
    });
  }

  if (p.deepbookSwap && Object.keys(p.deepbookSwap.pools).length > 0) {
    tools.push({
      type: "function",
      function: {
        name: "swap",
        description:
          "Swap on DeepBook through the swap adapter. Proceeds land back in the agency.",
        parameters: {
          type: "object",
          properties: {
            pool_id: {
              type: "string",
              // Short pool keys (e.g. "SUI_DBUSDC") not raw 0x… ids — small
              // models truncate long hex. Resolved back server-side.
              enum: Object.keys(p.deepbookSwap.pools).map(poolKey),
            },
            direction: {
              type: "string",
              enum: ["base_to_quote", "quote_to_base"],
            },
            amount_in: {
              type: "string",
              description:
                "Raw u64 amount in smallest units. Must satisfy BOTH the pool's max input and the input coin's per-swap cap in your limits, and not exceed the agency balance.",
            },
            min_out: {
              type: "string",
              description: "Raw u64 minimum output (slippage guard).",
            },
          },
          required: ["pool_id", "direction", "amount_in", "min_out"],
        },
      },
    });
  }

  return tools;
}

// ─── Tool dispatch → real PTBs ───────────────────────────────────────────────

// pool id → short key (e.g. "SUI_DBUSDC"); falls back to the id if unknown.
function poolKey(poolId: string): string {
  const e = Object.entries(TESTNET_POOLS).find(([, p]) => p.id === poolId);
  return e ? e[0] : poolId;
}

// coin type → symbol (e.g. "SUI"); falls back to the type if unknown.
function coinSymbol(type: string): string {
  return COIN_SYMBOL[type] ?? type;
}

// Resolve a model-supplied value (short key OR raw id) to a pool entry.
function resolvePool(value: string): (typeof TESTNET_POOLS)[keyof typeof TESTNET_POOLS] {
  const byKey = TESTNET_POOLS[value as keyof typeof TESTNET_POOLS];
  if (byKey) return byKey;
  const byId = Object.values(TESTNET_POOLS).find((p) => p.id === value);
  if (byId) return byId;
  throw new Error(`Unknown pool '${value}'`);
}

// Resolve a model-supplied value (symbol OR raw type) to a coin type.
function resolveCoinType(value: string): string {
  return TESTNET_COIN_TYPES[value as keyof typeof TESTNET_COIN_TYPES] ?? value;
}

function executeTakeCoin(
  ctx: ActiveRunContext,
  args: { coin_type: string; amount: string },
) {
  const coinType = resolveCoinType(args.coin_type);
  const tx = new Transaction();
  tx.setSender(ctx.wallet.suiAddress);

  const coin = tx.add(
    suiClient.sigil.call.coinAdapter.take({
      arguments: {
        permit: ctx.permit.suiId,
        agency: ctx.permit.agencyId,
        cap: ctx.permitCapId,
        amount: BigInt(args.amount),
      },
      typeArguments: [coinType],
    }),
  );
  tx.transferObjects([coin], ctx.wallet.suiAddress);
  return tx;
}

function executeSwap(
  ctx: ActiveRunContext,
  args: {
    pool_id: string;
    direction: string;
    amount_in: string;
    min_out: string;
  },
) {
  const pool = resolvePool(args.pool_id);
  const tx = new Transaction();
  tx.setSender(ctx.wallet.suiAddress);

  if (args.direction === "base_to_quote") {
    tx.add(
      suiClient.sigil.call.deepbookSwap.swapBaseToQuote({
        arguments: {
          permit: ctx.permit.suiId,
          agency: ctx.permit.agencyId,
          cap: ctx.permitCapId,
          pool: pool.id,
          amountIn: BigInt(args.amount_in),
          minQuoteOut: BigInt(args.min_out),
          deepBudget: 0n,
        },
        typeArguments: [pool.base, pool.quote],
      }),
    );
  } else if (args.direction === "quote_to_base") {
    tx.add(
      suiClient.sigil.call.deepbookSwap.swapQuoteToBase({
        arguments: {
          permit: ctx.permit.suiId,
          agency: ctx.permit.agencyId,
          cap: ctx.permitCapId,
          pool: pool.id,
          amountIn: BigInt(args.amount_in),
          minBaseOut: BigInt(args.min_out),
          deepBudget: 0n,
        },
        typeArguments: [pool.base, pool.quote],
      }),
    );
  } else {
    throw new Error(`Unknown swap direction '${args.direction}'`);
  }
  return tx;
}

function buildTxForToolCall(
  ctx: ActiveRunContext,
  call: OpenAI.Chat.Completions.ChatCompletionMessageToolCall,
): Transaction {
  // OpenAI/OpenRouter return tool args as a JSON-encoded string.
  const args = JSON.parse(call.function.arguments) as Record<string, string>;
  // Some models (Gemini) namespace tool names, e.g. "default_api.swap".
  const name = call.function.name.split(".").pop() ?? call.function.name;
  switch (name) {
    case "take_coin":
      return executeTakeCoin(
        ctx,
        args as { coin_type: string; amount: string },
      );
    case "swap":
      return executeSwap(
        ctx,
        args as {
          pool_id: string;
          direction: string;
          amount_in: string;
          min_out: string;
        },
      );
    default:
      throw new Error(`Model called unknown tool '${call.function.name}'`);
  }
}

// ─── Handler entry ───────────────────────────────────────────────────────────

/** One-line human description of a tool call, for the Activity feed. */
function summarizeToolCall(
  call: OpenAI.Chat.Completions.ChatCompletionMessageToolCall,
): string {
  let args: Record<string, string> = {};
  try {
    args = JSON.parse(call.function.arguments) as Record<string, string>;
  } catch {
    /* keep empty */
  }
  const name = call.function.name.split(".").pop() ?? call.function.name;
  if (name === "take_coin") {
    return `Withdraw ${args.amount ?? "?"} of ${args.coin_type ?? "?"}`;
  }
  if (name === "swap") {
    const dir = args.direction === "quote_to_base" ? "quote→base" : "base→quote";
    return `Swap ${args.amount_in ?? "?"} ${dir} on ${args.pool_id ?? "?"}`;
  }
  return `Call ${name}`;
}

/** Trim model reasoning to a feed-friendly length. */
function clip(s: string, max = 200): string {
  const t = s.trim().replace(/\s+/g, " ");
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}

export async function handleLlmAgent(ctx: RunContext): Promise<HandlerResult> {
  assertPermitActive(ctx);
  const cfg = ctx.agent.config as LlmAgentNodeConfig;
  const route = MODEL_MAP[cfg.model];
  if (!route) throw new Error(`Model ${cfg.model} is not supported`);

  console.log(`🤖 [llm-agent:${cfg.model}] ${ctx.agent.label} tick`, {
    wallet: ctx.wallet.suiAddress,
    permit: ctx.permit.suiId,
  });

  // Live balances so the model never proposes more than the agency holds.
  const agencyRow = await db.query.indexedAgencies.findFirst({
    where: { suiId: ctx.permit.agencyId },
    columns: { balances: true },
  });
  const balances = agencyRow?.balances ?? {};

  const tools = toolsForPolicies(ctx.permit.policies);
  const noActions = tools.length === 0;
  const limits = describeLimits(ctx.permit.policies, balances);

  const userPrompt = noActions
    ? "It is time for your scheduled tick. No on-chain tools are available under this permit; reply with what you would do if you had authority."
    : [
        "It is time for your scheduled tick. Decide whether to take action.",
        "If yes, call exactly one tool, keeping every amount within the limits below; if not, reply with your reasoning.",
        limits,
      ]
        .filter(Boolean)
        .join("\n\n");

  const response = await createCompletion(route, {
    max_tokens: 1024,
    messages: [
      {
        role: "system",
        content:
          cfg.systemPrompt ||
          "You are an autonomous on-chain agent. Act under the permit's rules.",
      },
      { role: "user", content: userPrompt },
    ],
    ...(noActions ? {} : { tools, tool_choice: "auto" as const }),
  });

  const choice = response.choices[0];
  if (!choice) throw new Error("OpenRouter returned no choices");
  const message = choice.message;
  const reasoning = message.content?.trim() ?? "";

  if (reasoning) console.log(`💭 [llm-agent] ${reasoning}`);

  const toolCall = message.tool_calls?.[0];
  if (!toolCall) {
    // No action this tick — still record what the model thought so the user
    // sees the agent is alive and reasoning, not silently idle.
    return {
      txDigest: null,
      summary: reasoning ? `Held — ${clip(reasoning)}` : "Held — no action taken",
    };
  }

  const action = summarizeToolCall(toolCall);
  const tx = buildTxForToolCall(ctx, toolCall);
  const signer = await loadAgentSigner(db, masterKey, ctx.wallet.id);
  let result;
  try {
    result = await suiClient.signAndExecuteTransaction({
      signer,
      transaction: tx,
    });
  } catch (err) {
    throw new OnChainTxError(
      `${action} failed: ${err instanceof Error ? err.message : String(err)}`,
      { cause: err },
    );
  }
  const digest = result.$kind === 'Transaction' ? result.Transaction.digest : result.FailedTransaction.digest;
  console.log(
    `✅ [llm-agent] ${toolCall.function.name} tx submitted: ${digest}`,
  );
  return { txDigest: digest, summary: action };
}

// ─── OpenRouter call with paid fallback ──────────────────────────────────────

type CompletionParams = Omit<
  OpenAI.Chat.Completions.ChatCompletionCreateParamsNonStreaming,
  "model"
>;

async function createCompletion(
  route: ModelRoute,
  params: CompletionParams,
): Promise<OpenAI.Chat.Completions.ChatCompletion> {
  const client = getOpenRouter();
  try {
    return await client.chat.completions.create({ ...params, model: route.primary });
  } catch (err) {
    if (!route.fallback || !isModelUnavailable(err)) throw err;
    console.warn(
      `⚠️  [llm-agent] ${route.primary} unavailable (${(err as { status?: number }).status}); retrying on ${route.fallback}`,
    );
    return await client.chat.completions.create({ ...params, model: route.fallback });
  }
}
