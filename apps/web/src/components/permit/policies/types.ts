import type { ComponentType } from "react";
import type { Transaction, TransactionObjectArgument } from "@mysten/sui/transactions";
import type { CoinKey } from "@sigil/config";
import type { useSigilClient } from "@/hooks/useSigilClient";
import type { ResolvedCoin } from "@/lib/coins/helpers";
import type { CoinConfigForm } from "./spending/form";
import type { SwapConfigForm } from "./quickswap/form";
import type { OrderbookConfigForm } from "./orderbook/form";

type Sigil = ReturnType<typeof useSigilClient>["sigil"];

// ─── Data shapes ───────────────────────────────────────────────────────────────

export type PolicyKind = "spending" | "quickswap" | "orderbook";

export type PolicyConfig =
	| { id: string; kind: "spending"; config: CoinConfigForm }
	| { id: string; kind: "quickswap"; config: SwapConfigForm }
	| { id: string; kind: "orderbook"; config: OrderbookConfigForm };

// ─── Publish-side contracts ────────────────────────────────────────────────────

export interface PolicyBuildCtx {
	tx: Transaction;
	sigil: Sigil;
	permit: TransactionObjectArgument;
	cap: TransactionObjectArgument;
	resolveCoin: (key: CoinKey) => ResolvedCoin;
}

/**
 * Live-chain shape of a policy's adapter slot, used as a diff baseline.
 *
 * - `null` means the adapter slot is not registered on chain → full apply.
 * - present means the slot is registered → emit set/remove for the deltas.
 */
export interface PolicyChainShape {
	coinTypes?: Set<string>;
	poolIds?: Set<string>;
}

export interface PolicyModule<P extends PolicyConfig = PolicyConfig> {
	kind: P["kind"];
	/**
	 * Emit tx commands to bring chain in sync with `current`.
	 *
	 * - `prev === null`: adapter not registered yet — emit `register` + set every entry.
	 * - `prev !== null`: emit `setX` for every current entry (idempotent on chain) and
	 *   `removeX` for each chain entry not present in `current`.
	 */
	build?: (current: P, prev: PolicyChainShape | null, ctx: PolicyBuildCtx) => void;
	/**
	 * Emit per-entry removals against a live chain shape when the policy kind
	 * disappears from the canvas. The adapter slot stays registered (no Move-side
	 * unregister wrapper for these adapters).
	 */
	dropAll?: (prev: PolicyChainShape, ctx: PolicyBuildCtx) => void;
}

// ─── Per-kind module (Inspector iteration, registry) ──────────────────────────

type ConfigOf<K extends PolicyKind> = Extract<PolicyConfig, { kind: K }>["config"];
type PolicyOf<K extends PolicyKind> = Extract<PolicyConfig, { kind: K }>;

export interface PolicyKindModule<K extends PolicyKind = PolicyKind> {
	kind: K;
	label: string;
	description: string;
	defaultConfig: () => ConfigOf<K>;
	Form: ComponentType<{
		config: ConfigOf<K>;
		onChange: (next: ConfigOf<K>) => void;
	}>;
	publish: PolicyModule<PolicyOf<K>>;
}
