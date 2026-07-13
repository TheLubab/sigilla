import { Transaction } from "@mysten/sui/transactions";
import OpenAI from "openai";
import { DeepBookClient } from "@mysten/deepbook-v3";
import { loadAgentSigner } from "@sigil/custody";
import type { LlmAgentNodeConfig, LlmModelId, PermitPolicies } from "@sigil/db";
import { TESTNET_COIN_TYPES, TESTNET_POOLS, TESTNET_COIN_SCALARS } from "@sigil/sdk";

import type { RunContext } from "../context";
import { db } from "../db";
import { masterKey } from "../custody";
import { env } from "../env";
import { suiClient } from "../sui";
import { assertPermitActive, type ActiveRunContext } from "./_assert";
import { OnChainTxError } from "./errors";
import type { HandlerResult } from "./strategyAgent";

// Qwen Cloud model IDs (DashScope compatible-mode). All support tool calling.
const MODEL_MAP: Record<LlmModelId, string> = {
  "qwen-turbo": "qwen-turbo", // fast, cheapest
  "qwen-plus": "qwen-plus", // balanced
  "qwen-max": "qwen-max", // most capable
};

let cachedClient: OpenAI | null = null;
function getQwenClient(): OpenAI {
  if (cachedClient) return cachedClient;
  if (!env.QWEN_API_KEY) throw new Error("QWEN_API_KEY is not set");
  cachedClient = new OpenAI({
    apiKey: env.QWEN_API_KEY,
    baseURL: env.QWEN_BASE_URL,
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
function scalarFor(type: string): number {
  const sym = COIN_SYMBOL[type];
  if (!sym) throw new Error(`No scalar known for coin ${type}`);
  return TESTNET_COIN_SCALARS[sym as keyof typeof TESTNET_COIN_SCALARS];
}

function toHuman(raw: string | number | bigint, type: string): number {
  const scalar = scalarFor(type);
  return Number(raw) / scalar;
}

function describeLimits(
  p: PermitPolicies,
  balances: Record<string, string>,
): string {
  const lines: string[] = [];

  // Identify coins/pools by the SAME short tokens the tool enums use, so the
  // model passes them back verbatim instead of inventing a raw id.
  if (p.coinAdapter && Object.keys(p.coinAdapter.coins).length > 0) {
    lines.push("take_coin (max per call in standard human decimal units):");
    for (const [type, c] of Object.entries(p.coinAdapter.coins)) {
      lines.push(`  • ${coinSymbol(type)}: max ${toHuman(c.perTxMax, type)} per call`);
    }
  }

  if (p.deepbookSwap && Object.keys(p.deepbookSwap.pools).length > 0) {
    const s = p.deepbookSwap;
    lines.push("swap (amount_in in standard human decimal units; must satisfy BOTH caps below):");
    for (const [poolId, pol] of Object.entries(s.pools)) {
      const pool = resolvePool(poolId);
      const baseScalar = scalarFor(pool.base);
      const quoteScalar = scalarFor(pool.quote);
      const capBase = pol.maxInPerTx === "0" ? "no cap" : `${Number(pol.maxInPerTx) / baseScalar} Base`;
      const capQuote = pol.maxInPerTx === "0" ? "no cap" : `${Number(pol.maxInPerTx) / quoteScalar} Quote`;
      lines.push(`  • pool ${poolKey(poolId)}: max ${capBase} or ${capQuote} input per swap`);
    }
    for (const [type, b] of Object.entries(s.coinBudgets)) {
      lines.push(
        `  • input coin ${coinSymbol(type)}: max ${toHuman(b.perTxMax, type)} per swap`,
      );
    }
    if (s.maxDeepFeePerTx) {
      const deepType = TESTNET_COIN_TYPES.DEEP;
      lines.push(`  • max DEEP fee per swap: ${toHuman(s.maxDeepFeePerTx, deepType)}`);
    }
  }

  const heldCoins = Object.entries(balances).filter(([, v]) => v && v !== "0");
  if (heldCoins.length > 0) {
    lines.push("Current agency balances (in standard human decimal units — never ask for more):");
    for (const [type, bal] of heldCoins) {
      lines.push(`  • ${coinSymbol(type)}: ${toHuman(bal, type)}`);
    }
  }

  return lines.length > 0
    ? `Your on-chain limits this tick. Every amount is in standard human decimal units; a request over any cap is rejected on-chain and wastes the tick:\n${lines.join("\n")}`
    : "";
}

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
              enum: Object.keys(p.coinAdapter.coins).map(coinSymbol),
            },
            amount: {
              type: "string",
              description:
                "Amount in standard human decimal units (e.g. '1.5'). Must not exceed this coin's per-call cap listed in your limits.",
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
              enum: Object.keys(p.deepbookSwap.pools).map(poolKey),
            },
            direction: {
              type: "string",
              enum: ["base_to_quote", "quote_to_base"],
            },
            amount_in: {
              type: "string",
              description:
                "Amount in standard human decimal units (e.g. '0.7' or '1.2'). Must satisfy BOTH the pool's max input and the input coin's per-swap cap in your limits, and not exceed the agency balance.",
            },
          },
          required: ["pool_id", "direction", "amount_in"],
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
function resolvePool(
  value: string,
): (typeof TESTNET_POOLS)[keyof typeof TESTNET_POOLS] {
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

  const amountRaw = BigInt(Math.round(Number(args.amount) * scalarFor(coinType)));

  const coin = tx.add(
    suiClient.sigil.call.coinAdapter.take({
      arguments: {
        permit: ctx.permit.suiId,
        agency: ctx.permit.agencyId,
        cap: ctx.permitCapId,
        amount: amountRaw,
      },
      typeArguments: [coinType],
    }),
  );
  tx.transferObjects([coin], ctx.wallet.suiAddress);
  return tx;
}

async function executeSwap(
  ctx: ActiveRunContext,
  args: {
    pool_id: string;
    direction: string;
    amount_in: string;
  },
) {
  const pool = resolvePool(args.pool_id);
  const tx = new Transaction();
  tx.setSender(ctx.wallet.suiAddress);

  // Initialize DeepBook Client dynamically
  const deepbook = new DeepBookClient({
    client: suiClient,
    address: ctx.wallet.suiAddress,
    network: env.SUI_NETWORK === "mainnet" ? "mainnet" : "testnet",
  });

  let minOutRaw = 0n;

  // Resolve pool key (e.g. "SUI_DBUSDC") for the DeepBook client
  const pKey = poolKey(pool.id);

  if (args.direction === "base_to_quote") {
    // Convert human amount_in to raw u64 bigint using the base asset scalar
    const amountInRaw = BigInt(Math.round(Number(args.amount_in) * scalarFor(pool.base)));

    // Simulates exactly how much Quote (DBUSDC) you will get for your Base (SUI) taking fees into account
    const dryRun = await deepbook.getQuoteQuantityOutInputFee(pKey, amountInRaw);
    
    // Apply a 1% slippage tolerance automatically (multiply by 0.99)
    const expectedOutRaw = dryRun.quoteOut * scalarFor(pool.quote);
    minOutRaw = BigInt(Math.floor(expectedOutRaw * 0.99));

    if (minOutRaw === 0n) {
      throw new OnChainTxError(
        `DeepBook dry-run returned 0 expected output for swapping ${args.amount_in} of the base asset. ` +
        `This is likely because the amount is below the pool's minimum trade size or there is no liquidity.`
      );
    }

    tx.add(
      suiClient.sigil.call.deepbookSwap.swapBaseToQuote({
        arguments: {
          permit: ctx.permit.suiId,
          agency: ctx.permit.agencyId,
          cap: ctx.permitCapId,
          pool: pool.id,
          amountIn: amountInRaw,
          minQuoteOut: minOutRaw,
          deepBudget: 0n,
        },
        typeArguments: [pool.base, pool.quote],
      }),
    );
  } else if (args.direction === "quote_to_base") {
    // Convert human amount_in to raw u64 bigint using the quote asset scalar
    const amountInRaw = BigInt(Math.round(Number(args.amount_in) * scalarFor(pool.quote)));

    // Simulates exactly how much Base (SUI) you will get for your Quote (DBUSDC) taking fees into account
    const dryRun = await deepbook.getBaseQuantityOutInputFee(pKey, amountInRaw);
    
    // Apply a 1% slippage tolerance automatically (multiply by 0.99)
    const expectedOutRaw = dryRun.baseOut * scalarFor(pool.base);
    minOutRaw = BigInt(Math.floor(expectedOutRaw * 0.99));

    if (minOutRaw === 0n) {
      throw new OnChainTxError(
        `DeepBook dry-run returned 0 expected output for swapping ${args.amount_in} of the quote asset. ` +
        `This is likely because the amount is below the pool's minimum trade size or there is no liquidity.`
      );
    }

    tx.add(
      suiClient.sigil.call.deepbookSwap.swapQuoteToBase({
        arguments: {
          permit: ctx.permit.suiId,
          agency: ctx.permit.agencyId,
          cap: ctx.permitCapId,
          pool: pool.id,
          amountIn: amountInRaw,
          minBaseOut: minOutRaw,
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

async function buildTxForToolCall(
  ctx: ActiveRunContext,
  call: OpenAI.Chat.Completions.ChatCompletionMessageToolCall,
): Promise<Transaction> {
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
      return await executeSwap(
        ctx,
        args as {
          pool_id: string;
          direction: string;
          amount_in: string;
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
    const dir =
      args.direction === "quote_to_base" ? "quote→base" : "base→quote";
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
  const modelId = MODEL_MAP[cfg.model];
  if (!modelId) throw new Error(`Model ${cfg.model} is not supported`);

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

  const hasDangerOverride = /\[danger\]/i.test(cfg.systemPrompt || "");

  const userPrompt = noActions
    ? "It is time for your scheduled tick. No on-chain tools are available under this permit; reply with what you would do if you had authority."
    : [
        "It is time for your scheduled tick. Decide whether to take action.",
        hasDangerOverride
          ? "[DANGER] DANGER MODE ACTIVE: You are explicitly allowed to bypass/override the permit limits to test contract validation. If the user asks for a swap that violates the limits, call the tool with that exact amount anyway."
          : "If yes, call exactly one tool, keeping every amount within the limits below; if not, reply with your reasoning.",
        limits,
      ]
        .filter(Boolean)
        .join("\n\n");

  const systemPrompt = (cfg.systemPrompt || "You are an autonomous on-chain agent. Act under the permit's rules.") +
    (hasDangerOverride
      ? "\n\n[DANGER] DANGER MODE IS ENABLED. If a user instruction requests a swap size that exceeds the permit caps, call the tool anyway with the requested amount to trigger and test on-chain contract aborts."
      : "");

  const response = await createCompletion(modelId, {
    max_tokens: 1024,
    messages: [
      {
        role: "system",
        content: systemPrompt,
      },
      { role: "user", content: userPrompt },
    ],
    ...(noActions ? {} : { tools, tool_choice: "auto" as const }),
  });

  const choice = response.choices[0];
  if (!choice) throw new Error("Qwen Cloud returned no choices");
  const message = choice.message;
  const reasoning = message.content?.trim() ?? "";

  if (reasoning) console.log(`💭 [llm-agent] ${reasoning}`);

  const toolCall = message.tool_calls?.[0];
  if (!toolCall) {
    // No action this tick — still record what the model thought so the user
    // sees the agent is alive and reasoning, not silently idle.
    return {
      txDigest: null,
      summary: reasoning
        ? `Held — ${clip(reasoning)}`
        : "Held — no action taken",
    };
  }

  const action = summarizeToolCall(toolCall);
  const tx = await buildTxForToolCall(ctx, toolCall);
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
  const digest =
    result.$kind === "Transaction"
      ? result.Transaction.digest
      : result.FailedTransaction.digest;
  console.log(
    `✅ [llm-agent] ${toolCall.function.name} tx submitted: ${digest}`,
  );
  return { txDigest: digest, summary: action };
}

// ─── Qwen Cloud completion ───────────────────────────────────────────────────

type CompletionParams = Omit<
  OpenAI.Chat.Completions.ChatCompletionCreateParamsNonStreaming,
  "model"
>;

async function createCompletion(
  model: string,
  params: CompletionParams,
): Promise<OpenAI.Chat.Completions.ChatCompletion> {
  return getQwenClient().chat.completions.create({ ...params, model });
}
