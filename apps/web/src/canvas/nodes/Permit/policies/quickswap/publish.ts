import { normalizeStructTag, normalizeSuiAddress } from "@mysten/sui/utils";
import { networkConfig, COINS } from "@/config";
import { coinByType, toRaw } from "@/lib/coins/helpers";
import type { PolicyBuildCtx, PolicyConfig, PolicyModule } from "../types";
import type { SwapCoinBudgetForm, SwapPoolPolicyForm } from "./form";

type Quickswap = Extract<PolicyConfig, { kind: "quickswap" }>;

const DEEP_DECIMALS = COINS.DEEP.decimals;

function emitSetCoinBudget(cb: SwapCoinBudgetForm, ctx: PolicyBuildCtx) {
	const { tx, sigil, permit, cap, resolveCoin } = ctx;
	const coin = resolveCoin(cb.coinKey);
	tx.add(sigil.call.deepbookSwap.setCoinBudget({
		arguments: {
			permit, cap,
			perTxMax: toRaw(cb.perTxMax, coin.decimals),
			windowsMax: cb.windows.map((w) => toRaw(w.max, coin.decimals)),
			windowsResetMs: cb.windows.map((w) => BigInt(w.resetMs)),
		},
		typeArguments: [coin.type],
	}));
}

function emitRemoveCoinBudgetByType(coinType: string, ctx: PolicyBuildCtx) {
	const { tx, sigil, permit, cap } = ctx;
	tx.add(sigil.call.deepbookSwap.removeCoinBudget({
		arguments: { permit, cap },
		typeArguments: [coinType],
	}));
}

function emitSetPoolPolicy(pp: SwapPoolPolicyForm, ctx: PolicyBuildCtx) {
	const { tx, sigil, permit, cap } = ctx;
	const pool = networkConfig.pools[pp.poolKey];
	const baseDecimals = coinByType(pool.base)?.decimals ?? 0;
	tx.add(sigil.call.deepbookSwap.setPoolPolicy({
		arguments: {
			permit, cap,
			maxInPerTx: toRaw(pp.maxInPerTx, baseDecimals),
			poolId: pool.id,
		},
	}));
}

function emitRemovePoolPolicyById(poolId: string, ctx: PolicyBuildCtx) {
	const { tx, sigil, permit, cap } = ctx;
	tx.add(sigil.call.deepbookSwap.removePoolPolicy({
		arguments: { permit, cap, poolId },
	}));
}

export const quickswapPolicy: PolicyModule<Quickswap> = {
	kind: "quickswap",
	build(current, prev, ctx) {
		const { tx, sigil, permit, cap } = ctx;
		if (prev === null) {
			tx.add(sigil.call.deepbookSwap.register({
				arguments: {
					permit, cap,
					maxDeepFeePerTx: toRaw(current.config.maxDeepFeePerTx, DEEP_DECIMALS),
				},
			}));
			for (const cb of current.config.coinBudgets) emitSetCoinBudget(cb, ctx);
			for (const pp of current.config.poolPolicies) emitSetPoolPolicy(pp, ctx);
			return;
		}

		// Always re-apply maxDeepFeePerTx (idempotent).
		tx.add(sigil.call.deepbookSwap.setMaxDeepFee({
			arguments: { permit, cap, amount: toRaw(current.config.maxDeepFeePerTx, DEEP_DECIMALS) },
		}));

		const currentCoinTypes = new Set<string>();
		for (const cb of current.config.coinBudgets) {
			const coin = ctx.resolveCoin(cb.coinKey);
			currentCoinTypes.add(normalizeStructTag(coin.type));
			emitSetCoinBudget(cb, ctx);
		}
		for (const onChain of prev.coinTypes ?? new Set()) {
			if (!currentCoinTypes.has(normalizeStructTag(onChain))) emitRemoveCoinBudgetByType(onChain, ctx);
		}

		const currentPoolIds = new Set<string>();
		for (const pp of current.config.poolPolicies) {
			const id = normalizeSuiAddress(networkConfig.pools[pp.poolKey].id);
			currentPoolIds.add(id);
			emitSetPoolPolicy(pp, ctx);
		}
		for (const onChain of prev.poolIds ?? new Set()) {
			if (!currentPoolIds.has(normalizeSuiAddress(onChain))) emitRemovePoolPolicyById(onChain, ctx);
		}
	},
	dropAll(prev, ctx) {
		for (const coinType of prev.coinTypes ?? new Set()) emitRemoveCoinBudgetByType(coinType, ctx);
		for (const poolId of prev.poolIds ?? new Set()) emitRemovePoolPolicyById(poolId, ctx);
	},
};
