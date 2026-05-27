"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, PlusSignIcon } from "@hugeicons/core-free-icons";
import { type NodeProps } from "@xyflow/react";
import { networkConfig } from "@/config";

import { cn } from "@/lib/utils";
import { DraftAgencyInitialDeposit } from "../types";
import type { AgencyNodeType } from "./Node";
import type { CoinKey } from "@/lib/hooks/useWalletCoins";
import { useCanvas } from "@/canvas/useCanvas";

const ALL_COINS = Object.keys(networkConfig.coinTypes) as CoinKey[];

export function EmptyState({ id, data }: NodeProps<AgencyNodeType>) {
	const patch = useCanvas((s) => s.patchNodeData);

	const deposits = data.draftAgency?.initialDeposits ?? [];

	const setDeposits = (next: DraftAgencyInitialDeposit[]) => {
		patch(id, {
			draftAgency: {
				...(data.draftAgency || {}),
				initialDeposits: next,
			},
		});
	};

	const handleAddEmpty = () => {
		const firstFree = ALL_COINS.find((k) => !deposits.some((d) => d.coinKey === k));
		if (!firstFree) return;
		setDeposits([...deposits, { coinKey: firstFree, amount: "" }]);
	};

	const handleSet = (i: number, p: Partial<DraftAgencyInitialDeposit>) => {
		setDeposits(deposits.map((d, idx) => (idx === i ? { ...d, ...p } : d)));
	};

	const handleRemove = (i: number) => {
		setDeposits(deposits.filter((_, idx) => idx !== i));
	};

	const { errorMessage } = data;
	const taken = new Set(deposits.map((d) => d.coinKey));
	const canAdd = ALL_COINS.some((k) => !taken.has(k));

	return (
		<main className="relative z-50 p-4 h-full flex flex-col">
			<div className="flex justify-between items-center mb-2 text-xxs uppercase font-semibold tracking-wider">
				<span className="opacity-70">Initial deposit</span>
				<div className="flex items-center gap-1">
					<span className="h-1.5 w-1.5 rounded-full bg-amber-600" />
					<span className="opacity-70">Draft</span>
				</div>
			</div>

			<ul className="flex flex-col gap-1.5 mb-2">
				{deposits.length === 0 ? (
					<li className="rounded-xl bg-base-50/25 px-2.5 py-2 text-center text-xxs uppercase font-semibold tracking-wider opacity-70">
						Funded on publish · pick assets below
					</li>
				) : (
					deposits.map((d, i) => (
						<DepositRow
							key={d.coinKey}
							row={d}
							allCoins={ALL_COINS}
							taken={taken}
							disabled={false}
							onChange={(p) => handleSet(i, p)}
							onRemove={() => handleRemove(i)}
						/>
					))
				)}
			</ul>

			{errorMessage && (
				<div className="mb-2 rounded-xl bg-red-100/80 px-2.5 py-1.5 font-mono text-[10.5px] leading-snug text-red-900">
					{errorMessage}
				</div>
			)}

			<button
				type="button"
				onClick={handleAddEmpty}
				disabled={!canAdd}
				className={cn(
					"mt-auto flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl font-medium transition-all",
					canAdd
						? "bg-base-50/40 hover:bg-base-50/60 cursor-pointer"
						: "bg-base-50/20 cursor-not-allowed opacity-50",
				)}
			>
				<HugeiconsIcon icon={PlusSignIcon} className="h-3.5 w-3.5" strokeWidth={2.5} />
				{canAdd ? "Add asset" : "All coins added"}
			</button>
		</main>
	);
}

interface DepositRowProps {
	row: DraftAgencyInitialDeposit;
	allCoins: readonly CoinKey[];
	taken: Set<CoinKey>;
	disabled: boolean;
	onChange: (patch: Partial<DraftAgencyInitialDeposit>) => void;
	onRemove: () => void;
}

function DepositRow({ row, allCoins, taken, disabled, onChange, onRemove }: DepositRowProps) {
	const options = allCoins.filter((k) => k === row.coinKey || !taken.has(k));

	return (
		<li className="flex items-center gap-1.5 rounded-xl bg-base-50/40 px-2 py-1.5 font-medium">
			<select
				value={row.coinKey}
				onChange={(e) => onChange({ coinKey: e.target.value as CoinKey })}
				disabled={disabled}
				className="bg-transparent outline-none cursor-pointer pr-0.5 py-0 text-xs"
			>
				{options.map((k) => (
					<option key={k} value={k}>
						{k}
					</option>
				))}
			</select>
			<input
				inputMode="decimal"
				placeholder="0.00"
				value={row.amount}
				onChange={(e) => onChange({ amount: e.target.value })}
				disabled={disabled}
				className="flex-1 min-w-0 bg-transparent font-mono text-xs outline-none text-right placeholder:opacity-50 tabular-nums"
			/>
			<button
				type="button"
				onClick={onRemove}
				disabled={disabled}
				aria-label="Remove deposit"
				className="rounded p-0.5 opacity-60 hover:opacity-100 hover:bg-black/10 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
			>
				<HugeiconsIcon icon={Cancel01Icon} className="h-3 w-3" strokeWidth={2.5} />
			</button>
		</li>
	);
}
