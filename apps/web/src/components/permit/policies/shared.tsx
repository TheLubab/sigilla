"use client";

import { Fragment, type ReactNode, useState } from "react";
import { XIcon, PlusIcon } from "@phosphor-icons/react/dist/ssr";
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
	"rounded border border-base-200 bg-base-50 px-1.5 py-0.5 text-xs text-base-900 outline-none focus:border-primary-500";

export const blockCardCls =
	"flex flex-col gap-2 rounded border border-base-200 bg-white p-2.5";

// ─── Components ───────────────────────────────────────────────────────────────

export function SubLabel({ label, info }: { label: string; info?: string }) {
	return (
		<div className="flex items-center gap-1.5">
			<span className="shrink-0 text-[9px] font-bold uppercase tracking-widest text-base-400">
				{label}
			</span>
			{info && <InfoIcon text={info} />}
			<div className="h-px flex-1 bg-base-200" />
		</div>
	);
}

export function RowLabel({ children }: { children: React.ReactNode }) {
	return <span className="text-xs text-base-500">{children}</span>;
}

export function RemoveBtn({ onClick }: { onClick: () => void }) {
	return (
		<button
			type="button"
			onClick={onClick}
			className="shrink-0 rounded p-0.5 text-base-400 transition-colors hover:text-danger-500"
		>
			<XIcon className="h-3 w-3" weight="bold" />
		</button>
	);
}

export function AddLink({ onClick, label }: { onClick: () => void; label: string }) {
	return (
		<button
			type="button"
			onClick={onClick}
			className="flex items-center gap-1.5 self-start rounded border border-dashed border-base-300 px-2 py-1 text-xs text-base-500 transition-colors hover:border-primary-500 hover:text-primary-700"
		>
			<PlusIcon className="h-3 w-3" weight="bold" />
			{label}
		</button>
	);
}

export function NumInput({
	value,
	onChange,
	min,
	max,
}: {
	value: number;
	onChange: (n: number) => void;
	min?: number;
	max?: number;
}) {
	const [raw, setRaw] = useState(() => (value === 0 ? "" : String(value)));

	return (
		<input
			type="text"
			inputMode="decimal"
			value={raw}
			placeholder={min !== undefined ? String(min) : "0"}
			onChange={(e) => {
				const str = e.target.value;
				if (str !== "" && !/^\d*\.?\d*$/.test(str)) return;
				setRaw(str);
				const n = toNum(str);
				if (str !== "" && str !== "." && !isNaN(n)) onChange(n);
			}}
			className="w-16 rounded border border-base-200 bg-base-50 px-1.5 py-0.5 text-right font-mono text-xs text-base-900 outline-none focus:border-primary-500"
		/>
	);
}
