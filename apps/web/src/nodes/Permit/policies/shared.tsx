"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { networkConfig } from "@/config";
import { InfoIcon } from "@/canvas/ui/inspector/primitives";
import type { PolicyConfig } from "..";

// ─── Types ────────────────────────────────────────────────────────────────────

export type CoinKey = keyof typeof networkConfig.coinTypes;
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
