import type { PolicyKind, PolicyKindModule } from "./types";
import { spendingModule } from "./spending";
import { quickswapModule } from "./quickswap";
import { orderbookModule } from "./orderbook";

// Order matters: this is the order policies render in the Inspector.
export const POLICY_MODULES = [spendingModule, quickswapModule, orderbookModule] as const;

export function policyFor<K extends PolicyKind>(kind: K): PolicyKindModule<K> {
	const m = POLICY_MODULES.find((m) => m.kind === kind);
	if (!m) throw new Error(`Unknown policy kind: ${kind}`);
	return m as unknown as PolicyKindModule<K>;
}

export type {
	PolicyConfig, PolicyKind,
	PolicyModule, PolicyBuildCtx, PolicyChainShape, PolicyKindModule,
} from "./types";
