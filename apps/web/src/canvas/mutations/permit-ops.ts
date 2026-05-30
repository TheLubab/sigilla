"use client";

import { useMemo } from "react";
import type { CoinKey } from "@sigil/config";
import { networkConfig } from "@/config";
import { makeCoinCache, toRaw } from "@/lib/coins/helpers";
import { usePermitMutation } from "./usePermitMutation";

/**
 * Per-operation mutation hooks. Each one builds a single-call PTB,
 * signs, awaits, and invalidates the affected live queries. Designed
 * so the UI calls a hook and renders a "Saving…" pip without thinking
 * about transactions.
 */

interface PermitArgs {
	permitId: string;
	ownerCapId: string;
	agencyId?: string;
}

// ─── Expiry ────────────────────────────────────────────────────────────────

export function useSetPermitExpiry() {
	return usePermitMutation<PermitArgs & { expiresAtMs: number }>((ctx, args) => {
		ctx.tx.add(ctx.sigil.call.permit.setExpiry({
			arguments: {
				permit: args.permitId,
				cap: args.ownerCapId,
				expiresAt: args.expiresAtMs,
			},
		}));
	});
}

// ─── Spending (coin_adapter) ───────────────────────────────────────────────

export function useRegisterCoinAdapter() {
	return usePermitMutation<PermitArgs>((ctx, args) => {
		ctx.tx.add(ctx.sigil.call.coinAdapter.register({
			arguments: { permit: args.permitId, cap: args.ownerCapId },
		}));
	});
}

export interface SetSpendingPolicyArgs extends PermitArgs {
	coinKey: CoinKey;
	perTxMax: number;
	windows: { max: number; resetMs: number }[];
}

export function useSetSpendingPolicy() {
	return usePermitMutation<SetSpendingPolicyArgs>((ctx, args) => {
		const { useCoin } = makeCoinCache();
		const coin = useCoin(args.coinKey);
		ctx.tx.add(ctx.sigil.call.coinAdapter.setPolicy({
			arguments: {
				permit: args.permitId,
				cap: args.ownerCapId,
				perTxMax: toRaw(args.perTxMax, coin.decimals),
				windowsMax: args.windows.map((w) => toRaw(w.max, coin.decimals)),
				windowsResetMs: args.windows.map((w) => BigInt(w.resetMs)),
			},
			typeArguments: [coin.type],
		}));
	});
}

export function useRemoveSpendingPolicy() {
	return usePermitMutation<PermitArgs & { coinType: string }>((ctx, args) => {
		ctx.tx.add(ctx.sigil.call.coinAdapter.removePolicy({
			arguments: { permit: args.permitId, cap: args.ownerCapId },
			typeArguments: [args.coinType],
		}));
	});
}

// ─── Quickswap (deepbook_swap_adapter) ─────────────────────────────────────

export function useRegisterQuickswapAdapter() {
	return usePermitMutation<PermitArgs & { maxDeepFeePerTx: number }>((ctx, args) => {
		const { useCoin } = makeCoinCache();
		const deep = useCoin("DEEP" as CoinKey);
		ctx.tx.add(ctx.sigil.call.deepbookSwap.register({
			arguments: {
				permit: args.permitId,
				cap: args.ownerCapId,
				maxDeepFeePerTx: toRaw(args.maxDeepFeePerTx, deep.decimals),
			},
		}));
	});
}

export interface SetPoolPolicyArgs extends PermitArgs {
	poolKey: keyof typeof networkConfig.pools;
	maxInPerTx: number;
}

export function useSetPoolPolicy() {
	return usePermitMutation<SetPoolPolicyArgs>((ctx, args) => {
		const pool = networkConfig.pools[args.poolKey];
		const { useCoin } = makeCoinCache();
		// Pool `base` is a coin type string. Look up its decimals via the cache.
		const baseEntry = Object.entries(networkConfig.coinTypes).find(
			([, type]) => type === pool.base,
		);
		const baseDecimals = baseEntry ? useCoin(baseEntry[0] as CoinKey).decimals : 0;
		ctx.tx.add(ctx.sigil.call.deepbookSwap.setPoolPolicy({
			arguments: {
				permit: args.permitId,
				cap: args.ownerCapId,
				poolId: pool.id,
				maxInPerTx: toRaw(args.maxInPerTx, baseDecimals),
			},
		}));
	});
}

export function useRemovePoolPolicy() {
	return usePermitMutation<PermitArgs & { poolId: string }>((ctx, args) => {
		ctx.tx.add(ctx.sigil.call.deepbookSwap.removePoolPolicy({
			arguments: {
				permit: args.permitId,
				cap: args.ownerCapId,
				poolId: args.poolId,
			},
		}));
	});
}

export interface SetCoinBudgetArgs extends PermitArgs {
	coinKey: CoinKey;
	perTxMax: number;
	windows: { max: number; resetMs: number }[];
}

export function useSetCoinBudget() {
	return usePermitMutation<SetCoinBudgetArgs>((ctx, args) => {
		const { useCoin } = makeCoinCache();
		const coin = useCoin(args.coinKey);
		ctx.tx.add(ctx.sigil.call.deepbookSwap.setCoinBudget({
			arguments: {
				permit: args.permitId,
				cap: args.ownerCapId,
				perTxMax: toRaw(args.perTxMax, coin.decimals),
				windowsMax: args.windows.map((w) => toRaw(w.max, coin.decimals)),
				windowsResetMs: args.windows.map((w) => BigInt(w.resetMs)),
			},
			typeArguments: [coin.type],
		}));
	});
}

export function useRemoveCoinBudget() {
	return usePermitMutation<PermitArgs & { coinType: string }>((ctx, args) => {
		ctx.tx.add(ctx.sigil.call.deepbookSwap.removeCoinBudget({
			arguments: { permit: args.permitId, cap: args.ownerCapId },
			typeArguments: [args.coinType],
		}));
	});
}

export function useSetMaxDeepFee() {
	return usePermitMutation<PermitArgs & { maxDeepFeePerTx: number }>((ctx, args) => {
		const { useCoin } = makeCoinCache();
		const deep = useCoin("DEEP" as CoinKey);
		ctx.tx.add(ctx.sigil.call.deepbookSwap.setMaxDeepFee({
			arguments: {
				permit: args.permitId,
				cap: args.ownerCapId,
				amount: toRaw(args.maxDeepFeePerTx, deep.decimals),
			},
		}));
	});
}

// ─── Revoke (kill switch) ──────────────────────────────────────────────────

export function useRevoke() {
	return usePermitMutation<PermitArgs>({
		buildTx: (ctx, args) => {
			ctx.tx.add(ctx.sigil.call.permit.setExpiry({
				arguments: {
					permit: args.permitId,
					cap: args.ownerCapId,
					expiresAt: 1,
				},
			}));
		},
		// Flip the permit's expiresAtMs in the agency cache so the UI shows
		// "Revoked" before the indexer catches up. The expired check derives
		// from `expiresAtMs > 0 && < Date.now()`.
		optimisticUpdate: (queryClient, args) => {
			if (!args.agencyId) return;
			queryClient.setQueryData(["agency-live", args.agencyId], (prev: unknown) => {
				if (!prev || typeof prev !== "object") return prev;
				const p = prev as { permits?: { permitId: string; expiresAtMs: string }[] };
				if (!p.permits) return prev;
				return {
					...p,
					permits: p.permits.map((permit) =>
						permit.permitId === args.permitId ? { ...permit, expiresAtMs: "1" } : permit,
					),
				};
			});
		},
	});
}

// Re-exported for ergonomics when a parent wants all the mutators bundled.
export function usePermitOps() {
	const setExpiry = useSetPermitExpiry();
	const registerSpending = useRegisterCoinAdapter();
	const setSpending = useSetSpendingPolicy();
	const removeSpending = useRemoveSpendingPolicy();
	const registerQuickswap = useRegisterQuickswapAdapter();
	const setPool = useSetPoolPolicy();
	const removePool = useRemovePoolPolicy();
	const setBudget = useSetCoinBudget();
	const removeBudget = useRemoveCoinBudget();
	const setMaxDeepFee = useSetMaxDeepFee();
	const revoke = useRevoke();
	return useMemo(
		() => ({
			setExpiry, registerSpending, setSpending, removeSpending,
			registerQuickswap, setPool, removePool, setBudget, removeBudget,
			setMaxDeepFee, revoke,
		}),
		[
			setExpiry, registerSpending, setSpending, removeSpending,
			registerQuickswap, setPool, removePool, setBudget, removeBudget,
			setMaxDeepFee, revoke,
		],
	);
}
