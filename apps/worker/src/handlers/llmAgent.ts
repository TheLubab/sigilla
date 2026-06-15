import { Transaction } from "@mysten/sui/transactions";
import OpenAI from "openai";
import { loadAgentSigner } from "@sigil/custody";
import type { LlmAgentNodeConfig, PermitPolicies } from "@sigil/db";
import { TESTNET_COIN_TYPES, TESTNET_POOLS } from "@sigil/sdk";

import type { RunContext } from "../context";
import { db } from "../db";
import { masterKey } from "../custody";
import { env } from "../env";
import { suiClient } from "../sui";
import { assertPermitActive, type ActiveRunContext } from "./_assert";
import { OnChainTxError } from "./errors";
import type { HandlerResult } from "./strategyAgent";

// Schema model alias → OpenRouter model id. All entries are free-tier models.
// Verify availability at https://openrouter.ai/models?fmt=table&q=free — free
// model ids occasionally rotate; update this map if a tick starts 404-ing.
const MODEL_MAP: Record<LlmAgentNodeConfig["model"], string> = {
  "deepseek-v3": "deepseek/deepseek-chat-v3-0324:free",
  "llama-3.3-70b": "meta-llama/llama-3.3-70b-instruct:free",
  "gemini-2.0-flash": "google/gemma-4-31b-it:free",
  "qwen-2.5-72b": "qwen/qwen-2.5-72b-instruct:free",
};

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
              enum: Object.keys(p.coinAdapter.coins),
            },
            amount: {
              type: "string",
              description: "Raw u64 amount in smallest units.",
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
              enum: Object.keys(p.deepbookSwap.pools),
            },
            direction: {
              type: "string",
              enum: ["base_to_quote", "quote_to_base"],
            },
            amount_in: {
              type: "string",
              description: "Raw u64 amount in smallest units.",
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

function findPoolEntry(poolId: string) {
  const entry = Object.entries(TESTNET_POOLS).find(([, p]) => p.id === poolId);
  if (!entry) throw new Error(`Unknown pool id ${poolId}`);
  return entry[1];
}

function executeTakeCoin(
  ctx: ActiveRunContext,
  args: { coin_type: string; amount: string },
) {
  const coinType =
    Object.values(TESTNET_COIN_TYPES).find((t) => t === args.coin_type) ??
    args.coin_type;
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
  const pool = findPoolEntry(args.pool_id);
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
  switch (call.function.name) {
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

export async function handleLlmAgent(ctx: RunContext): Promise<HandlerResult> {
  assertPermitActive(ctx);
  const cfg = ctx.agent.config as LlmAgentNodeConfig;
  const apiModel = MODEL_MAP[cfg.model];
  if (!apiModel) throw new Error(`Model ${cfg.model} is not supported`);

  console.log(`🤖 [llm-agent:${cfg.model}] ${ctx.agent.label} tick`, {
    wallet: ctx.wallet.suiAddress,
    permit: ctx.permit.suiId,
  });

  const tools = toolsForPolicies(ctx.permit.policies);
  const noActions = tools.length === 0;

  const response = await getOpenRouter().chat.completions.create({
    model: apiModel,
    max_tokens: 1024,
    messages: [
      {
        role: "system",
        content:
          cfg.systemPrompt ||
          "You are an autonomous on-chain agent. Act under the permit's rules.",
      },
      {
        role: "user",
        content: noActions
          ? "It is time for your scheduled tick. No on-chain tools are available under this permit; reply with what you would do if you had authority."
          : "It is time for your scheduled tick. Decide whether to take action. If yes, call exactly one tool; if not, reply with your reasoning.",
      },
    ],
    ...(noActions ? {} : { tools, tool_choice: "auto" as const }),
  });

  const choice = response.choices[0];
  if (!choice) throw new Error("OpenRouter returned no choices");
  const message = choice.message;

  if (message.content) console.log(`💭 [llm-agent] ${message.content}`);

  const toolCall = message.tool_calls?.[0];
  if (!toolCall) return { txDigest: null };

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
      `${toolCall.function.name} submission failed: ${err instanceof Error ? err.message : String(err)}`,
      { cause: err },
    );
  }
  console.log(
    `✅ [llm-agent] ${toolCall.function.name} tx submitted: ${result.digest}`,
  );
  return { txDigest: result.digest };
}
