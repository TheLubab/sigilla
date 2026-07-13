import { Transaction } from "@mysten/sui/transactions";
import { DeepBookClient } from "@mysten/deepbook-v3";
import { loadAgentSigner } from "@sigil/custody";
import type { StrategyAgentNodeConfig } from "@sigil/db";
import { TESTNET_COIN_SCALARS, TESTNET_COIN_TYPES, TESTNET_POOLS } from "@sigil/sdk";

import type { RunContext } from "../context";
import { db } from "../db";
import { masterKey } from "../custody";
import { env } from "../env";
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

function coinSymbol(type: string): string {
	return COIN_SYMBOL_BY_TYPE[type] ?? type;
}

async function runRebalance(
	ctx: ActiveRunContext,
	cfg: StrategyAgentNodeConfig["rebalance"],
): Promise<HandlerResult> {
	const weightA = cfg.weights[0];
	const weightB = cfg.weights[1];
	if (!weightA || !weightB) {
		throw new Error("Rebalance strategy currently requires exactly 2 assets configured in weights");
	}

	const coinA = weightA.coin;
	const coinB = weightB.coin;
	const typeA = TESTNET_COIN_TYPES[coinA as keyof typeof TESTNET_COIN_TYPES];
	const typeB = TESTNET_COIN_TYPES[coinB as keyof typeof TESTNET_COIN_TYPES];
	if (!typeA || !typeB) {
		throw new Error(`Unsupported coin symbol in weights: ${coinA} or ${coinB}`);
	}

	const poolEntry = Object.entries(TESTNET_POOLS).find(([, p]) =>
		(p.base === typeA && p.quote === typeB) || (p.base === typeB && p.quote === typeA)
	);
	if (!poolEntry) {
		throw new Error(`No testnet pool found to trade ${coinA} and ${coinB}`);
	}

	const pKey = poolEntry[0]; // e.g. "SUI_DBUSDC"
	const pool = poolEntry[1];

	const deepbook = new DeepBookClient({
		client: suiClient,
		address: ctx.wallet.suiAddress,
		network: env.SUI_NETWORK === "mainnet" ? "mainnet" : "testnet",
	});

	// Get current balances of base and quote coins in the agency
	const agencyRow = await db.query.indexedAgencies.findFirst({
		where: { suiId: ctx.permit.agencyId },
		columns: { balances: true },
	});
	const balances = agencyRow?.balances ?? {};

	const rawBase = BigInt(balances[pool.base] ?? "0");
	const rawQuote = BigInt(balances[pool.quote] ?? "0");

	const baseScalar = scalarFor(pool.base);
	const quoteScalar = scalarFor(pool.quote);

	const humanBase = Number(rawBase) / baseScalar;
	const humanQuote = Number(rawQuote) / quoteScalar;

	// Query midPrice (base price in quote, e.g. SUI price in DBUSDC)
	const price = await deepbook.midPrice(pKey);
	if (price <= 0) {
		throw new Error(`Invalid midPrice ${price} returned for pool ${pKey}`);
	}

	const baseVal = humanBase * price;
	const quoteVal = humanQuote;
	const totalVal = baseVal + quoteVal;

	if (totalVal <= 0) {
		return { txDigest: null, summary: "Skipped: zero portfolio value" };
	}

	const currentBasePct = (baseVal / totalVal) * 100;
	const targetBasePct = cfg.weights.find((w) => w.coin === coinSymbol(pool.base))?.pct ?? 0;

	const drift = currentBasePct - targetBasePct;
	const absDrift = Math.abs(drift);

	if (absDrift < cfg.driftThresholdPct) {
		return {
			txDigest: null,
			summary: `Balanced: ${coinSymbol(pool.base)} at ${currentBasePct.toFixed(1)}% (target ${targetBasePct}%, drift ${drift.toFixed(1)}% < ${cfg.driftThresholdPct}%)`,
		};
	}

	const tx = new Transaction();
	tx.setSender(ctx.wallet.suiAddress);
	let actionSummary = "";

	if (drift > 0) {
		// Base is overweight -> Sell base for quote (base_to_quote)
		const amountInBase = (totalVal * (drift / 100)) / price;
		let amountInRaw = BigInt(Math.round(amountInBase * baseScalar));
		if (amountInRaw > rawBase) amountInRaw = rawBase;

		if (amountInRaw <= 0n) {
			return { txDigest: null, summary: "Skipped: amount to sell is zero after rounding" };
		}

		const dryRun = await deepbook.getQuoteQuantityOutInputFee(pKey, amountInRaw);
		const expectedOutRaw = dryRun.quoteOut * quoteScalar;
		const minOutRaw = BigInt(Math.floor(expectedOutRaw * 0.99));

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
		actionSummary = `Sell ${(Number(amountInRaw) / baseScalar).toFixed(4)} ${coinSymbol(pool.base)} for ${coinSymbol(pool.quote)} (rebalance ${currentBasePct.toFixed(1)}% → ${targetBasePct}%)`;
	} else {
		// Base is underweight -> Buy base with quote (quote_to_base)
		const amountInQuote = totalVal * (absDrift / 100);
		let amountInRaw = BigInt(Math.round(amountInQuote * quoteScalar));
		if (amountInRaw > rawQuote) amountInRaw = rawQuote;

		if (amountInRaw <= 0n) {
			return { txDigest: null, summary: "Skipped: amount to buy is zero after rounding" };
		}

		const dryRun = await deepbook.getBaseQuantityOutInputFee(pKey, amountInRaw);
		const expectedOutRaw = dryRun.baseOut * baseScalar;
		const minOutRaw = BigInt(Math.floor(expectedOutRaw * 0.99));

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
		actionSummary = `Buy ${(Number(minOutRaw) / baseScalar).toFixed(4)} ${coinSymbol(pool.base)} with ${(Number(amountInRaw) / quoteScalar).toFixed(4)} ${coinSymbol(pool.quote)} (rebalance ${currentBasePct.toFixed(1)}% → ${targetBasePct}%)`;
	}

	const signer = await loadAgentSigner(db, masterKey, ctx.wallet.id);
	let result;
	try {
		result = await suiClient.signAndExecuteTransaction({ signer, transaction: tx });
	} catch (err) {
		throw new OnChainTxError(
			`Rebalance swap failed: ${err instanceof Error ? err.message : String(err)}`,
			{ cause: err },
		);
	}
	const digest = result.$kind === "Transaction" ? result.Transaction.digest : result.FailedTransaction.digest;
	console.log(`✅ [strategy-agent:rebalance] tx submitted: ${digest}`);
	return { txDigest: digest, summary: actionSummary };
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
			return runRebalance(ctx, cfg.rebalance);
	}
}
