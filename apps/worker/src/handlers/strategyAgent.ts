import { Transaction } from "@mysten/sui/transactions";
import { loadAgentSigner } from "@sigil/custody";
import type { StrategyAgentNodeConfig } from "@sigil/db";
import { TESTNET_COIN_SCALARS, TESTNET_COIN_TYPES, TESTNET_POOLS } from "@sigil/sdk";

import type { RunContext } from "../context";
import { db } from "../db";
import { masterKey } from "../custody";
import { suiClient } from "../sui";
import { assertPermitActive, type ActiveRunContext } from "./_assert";
import { OnChainTxError } from "./errors";

export type HandlerResult = {
	txDigest: string | null;
	/** Human one-liner of what happened this tick, surfaced in the Activity panel. */
	summary?: string;
};

type PoolKey = keyof typeof TESTNET_POOLS;
type CoinSymbol = keyof typeof TESTNET_COIN_SCALARS;

const COIN_SYMBOL_BY_TYPE: Record<string, CoinSymbol> = Object.fromEntries(
	(Object.entries(TESTNET_COIN_TYPES) as [CoinSymbol, string][]).map(
		([sym, type]) => [type, sym],
	),
);

function resolvePool(pair: string): { key: PoolKey; pool: typeof TESTNET_POOLS[PoolKey] } {
	const key = pair.replace("/", "_") as PoolKey;
	const pool = TESTNET_POOLS[key];
	if (!pool) throw new Error(`Unknown pool '${pair}'. Known: ${Object.keys(TESTNET_POOLS).join(", ")}`);
	return { key, pool };
}

function scalarFor(coinType: string): number {
	const sym = COIN_SYMBOL_BY_TYPE[coinType];
	if (!sym) throw new Error(`No scalar known for coin ${coinType}`);
	return TESTNET_COIN_SCALARS[sym];
}

async function runDca(ctx: ActiveRunContext, dca: StrategyAgentNodeConfig["dca"]): Promise<HandlerResult> {
	const { pool } = resolvePool(dca.pair);
	const scalar = scalarFor(pool.base);
	const amountIn = BigInt(Math.floor(dca.perTickAmount * scalar));
	if (amountIn <= 0n) throw new Error(`DCA perTickAmount must be positive (got ${dca.perTickAmount})`);

	const tx = new Transaction();
	tx.setSender(ctx.wallet.suiAddress);

	tx.add(suiClient.sigil.call.deepbookSwap.swapBaseToQuote({
		arguments: {
			permit: ctx.permit.suiId,
			agency: ctx.permit.agencyId,
			cap: ctx.permitCapId,
			pool: pool.id,
			amountIn,
			minQuoteOut: 0n,
			deepBudget: 0n,
		},
		typeArguments: [pool.base, pool.quote],
	}));

	const signer = await loadAgentSigner(db, masterKey, ctx.wallet.id);
	let result;
	try {
		result = await suiClient.signAndExecuteTransaction({ signer, transaction: tx });
	} catch (err) {
		throw new OnChainTxError(
			`DCA swap submission failed: ${err instanceof Error ? err.message : String(err)}`,
			{ cause: err },
		);
	}
	const digest = result.$kind === 'Transaction' ? result.Transaction.digest : result.FailedTransaction.digest;
	console.log(`✅ [strategy-agent:dca] tx submitted: ${digest}`);
	return { txDigest: digest };
}

export async function handleStrategyAgent(ctx: RunContext): Promise<HandlerResult> {
	assertPermitActive(ctx);
	const cfg = ctx.agent.config as StrategyAgentNodeConfig;
	console.log(`🟢 [strategy-agent:${cfg.strategy}] ${ctx.agent.label} tick`, {
		wallet: ctx.wallet.suiAddress,
		permit: ctx.permit.suiId,
	});

	switch (cfg.strategy) {
		case "dca":
			return runDca(ctx, cfg.dca);
		case "grid-maker":
			throw new Error("grid-maker not implemented — TODO: deepbook_orders_adapter.placeLimitOrder ladder against an external BalanceManager");
		case "rebalance":
			throw new Error("rebalance not implemented — TODO: per-coin balance reads + sequenced swaps to target weights");
	}
}
