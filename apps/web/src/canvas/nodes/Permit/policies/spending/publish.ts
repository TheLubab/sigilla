import { normalizeStructTag } from "@mysten/sui/utils";
import { toRaw } from "@/lib/coins/helpers";
import type { PolicyBuildCtx, PolicyConfig, PolicyModule } from "../types";
import type { CoinPolicyForm } from "./form";

type Spending = Extract<PolicyConfig, { kind: "spending" }>;

function emitSetPolicy(cp: CoinPolicyForm, ctx: PolicyBuildCtx) {
	const { tx, sigil, permit, cap, resolveCoin } = ctx;
	const coin = resolveCoin(cp.coinKey);
	tx.add(sigil.call.coinAdapter.setPolicy({
		arguments: {
			permit, cap,
			perTxMax: toRaw(cp.perTxMax, coin.decimals),
			windowsMax: cp.windows.map((w) => toRaw(w.max, coin.decimals)),
			windowsResetMs: cp.windows.map((w) => BigInt(w.resetMs)),
		},
		typeArguments: [coin.type],
	}));
}

function emitRemovePolicyByType(coinType: string, ctx: PolicyBuildCtx) {
	const { tx, sigil, permit, cap } = ctx;
	tx.add(sigil.call.coinAdapter.removePolicy({
		arguments: { permit, cap },
		typeArguments: [coinType],
	}));
}

export const spendingPolicy: PolicyModule<Spending> = {
	kind: "spending",
	build(current, prev, ctx) {
		if (prev === null) {
			ctx.tx.add(ctx.sigil.call.coinAdapter.register({ arguments: { permit: ctx.permit, cap: ctx.cap } }));
			for (const cp of current.config.coinPolicies) emitSetPolicy(cp, ctx);
			return;
		}
		// Idempotent: always re-set every current entry. Cheap enough; saves us from
		// parsing CoinPolicy bodies just to detect "unchanged."
		const currentTypes = new Set<string>();
		for (const cp of current.config.coinPolicies) {
			const coin = ctx.resolveCoin(cp.coinKey);
			currentTypes.add(normalizeStructTag(coin.type));
			emitSetPolicy(cp, ctx);
		}
		for (const onChain of prev.coinTypes ?? new Set()) {
			if (!currentTypes.has(normalizeStructTag(onChain))) emitRemovePolicyByType(onChain, ctx);
		}
	},
	dropAll(prev, ctx) {
		for (const coinType of prev.coinTypes ?? new Set()) emitRemovePolicyByType(coinType, ctx);
	},
};
