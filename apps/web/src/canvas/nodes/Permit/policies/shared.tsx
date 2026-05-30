"use client";

import { Fragment, type ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { COINS, networkConfig } from "@/config";
import { InfoIcon } from "@/canvas/ui/inspector/primitives";
import type { PolicyConfig } from "./types";
import type { CoinKey } from "@sigil/config"

// ─── Types ────────────────────────────────────────────────────────────────────

export type PoolKey = keyof typeof networkConfig.pools;

// ─── Data ─────────────────────────────────────────────────────────────────────

export const ALL_COINS = Object.keys(networkConfig.coinTypes) as CoinKey[];
export const ALL_POOLS = Object.keys(networkConfig.pools) as PoolKey[];

export const WINDOW_PERIODS = [
	{ label: "hour", ms: 3_600_000 },
	{ label: "day", ms: 86_400_000 },
	{ label: "week", ms: 604_800_000 },
] as const;

export const SIDE_OPTIONS: { label: string; value: 0 | 1 | 2 }[] = [
	{ label: "Buy and sell", value: 0 },
	{ label: "Buy only", value: 1 },
	{ label: "Sell only", value: 2 },
];

// ─── Defaults ─────────────────────────────────────────────────────────────────

export const DEFAULT_PER_TX = 100;
export const DEFAULT_WINDOW_MAX = 1000;
export const DEFAULT_ORDER_QTY = 50;

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function poolLabel(k: PoolKey) {
	return k.replace("_", "/");
}

export function toNum(s: string | number) {
	const n = Number(s);
	return isNaN(n) ? 0 : n;
}

export function replacePolicy(policies: PolicyConfig[], updated: PolicyConfig): PolicyConfig[] {
	return policies.map((p) => (p.kind === updated.kind ? updated : p));
}

export function setsEqual(a: Set<string>, b: Set<string>): boolean {
	if (a.size !== b.size) return false;
	for (const v of a) if (!b.has(v)) return false;
	return true;
}

export function coinTypeOf(key: CoinKey): string {
	return (COINS as Record<string, { type: string }>)[key]!.type;
}

// ─── ListEditor ───────────────────────────────────────────────────────────────

/**
 * Renders a vertical list of items with add/remove plumbing. The caller owns the
 * per-item UI via `renderItem(item, setItem, removeItem)`.
 *
 * Each form had the same array-management boilerplate (map → splice → onChange);
 * this widget collapses it into ~6 lines per list.
 */
export function ListEditor<T>({
	items, setItems, keyOf, renderItem, addLabel, canAdd, onAdd,
}: {
	items: T[];
	setItems: (next: T[]) => void;
	keyOf: (item: T, index: number) => string | number;
	renderItem: (item: T, setItem: (next: T) => void, removeItem: () => void) => ReactNode;
	addLabel: string;
	canAdd: boolean;
	onAdd: () => void;
}) {
	return (
		<div className="flex flex-col gap-2">
			{items.map((item, i) => {
				const setItem = (next: T) => setItems(items.map((it, idx) => (idx === i ? next : it)));
				const removeItem = () => setItems(items.filter((_, idx) => idx !== i));
				return <Fragment key={keyOf(item, i)}>{renderItem(item, setItem, removeItem)}</Fragment>;
			})}
			{canAdd && <AddLink label={addLabel} onClick={onAdd} />}
		</div>
	);
}

// ─── Styles ───────────────────────────────────────────────────────────────────

export const selectCls =
	"rounded border border-line bg-bg px-1.5 py-0.5 text-xs text-ink outline-none focus:border-accent";

export const blockCardCls =
	"flex flex-col gap-1.5 rounded-md border border-line/70 bg-bg/40 p-2";

// ─── Components ───────────────────────────────────────────────────────────────

export function SubLabel({ label, info }: { label: string; info?: string }) {
	return (
		<div className="flex items-center gap-1.5">
			<span className="shrink-0 text-[9px] font-bold uppercase tracking-widest text-muted/70">
				{label}
			</span>
			{info && <InfoIcon text={info} />}
			<div className="h-px flex-1 bg-line" />
		</div>
	);
}

export function RowLabel({ children }: { children: React.ReactNode }) {
	return <span className="text-xs text-muted">{children}</span>;
}

export function RemoveBtn({ onClick }: { onClick: () => void }) {
	return (
		<button
			type="button"
			onClick={onClick}
			className="shrink-0 rounded p-0.5 text-muted transition-colors hover:text-danger"
		>
			<HugeiconsIcon icon={Cancel01Icon} className="h-3 w-3" strokeWidth={2.5} />
		</button>
	);
}

export function AddLink({ onClick, label }: { onClick: () => void; label: string }) {
	return (
		<button
			type="button"
			onClick={onClick}
			className="self-start text-[10px] text-muted transition-colors hover:text-accent"
		>
			+ {label}
		</button>
	);
}

export function NumInput({
	value,
	onChange,
}: {
	value: number;
	onChange: (n: number) => void;
}) {
	return (
		<input
			type="number"
			inputMode="decimal"
			value={value === 0 ? "" : value}
			placeholder="0"
			onChange={(e) => onChange(toNum(e.target.value))}
			className="w-16 rounded border border-line bg-transparent px-1.5 py-0.5 text-right font-mono text-xs text-ink outline-none focus:border-accent"
		/>
	);
}
