"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";

import { networkConfig } from "@/config";
import type { CoinKey } from "@/lib/hooks/useWalletCoins";
import { cn } from "@/lib/utils";
import {
	CopyFieldRow,
	DeployingNotice,
	EmptyRow,
	ErrorBanner,
	InspectorSection,
} from "@/canvas/ui/inspector/primitives";

import type { DraftAgencyInitialDeposit } from "../types";
import type { AgencyNodeData } from "..";
import type { Node } from "@xyflow/react";
import { useCanvas } from "@/canvas/useCanvas";

const ALL_COINS = Object.keys(networkConfig.coinTypes) as CoinKey[];

const AGENCY_DESCRIPTION = "Holds the funds your agents draw from when they act.";

export function Inspector({ node }: { node: Node<AgencyNodeData, "agency"> }) {
	const patch = useCanvas((s) => s.patchNodeData);
	const data = node.data;
	const deposits = data.draftAgency?.initialDeposits ?? [];
	const deploying = data.state === "deploying";

	const setDeposits = (next: DraftAgencyInitialDeposit[]) => {
		patch(node.id, {
			draftAgency: { ...(data.draftAgency || {}), initialDeposits: next },
		});
	};

	const taken = new Set(deposits.map((d) => d.coinKey));
	const canAdd = !deploying && ALL_COINS.some((k) => !taken.has(k));

	const addDeposit = () => {
		const firstFree = ALL_COINS.find((k) => !taken.has(k));
		if (!firstFree) return;
		setDeposits([...deposits, { coinKey: firstFree, amount: "" }]);
	};

	if (data.state === "deployed" && data.agency) {
		return (
			<div className="flex flex-col gap-4">
				<p className="text-xs text-muted">{AGENCY_DESCRIPTION}</p>
				<InspectorSection label="Details">
					<CopyFieldRow label="Agency ID" value={data.agency.agencyId} />
					<CopyFieldRow label="Owner Cap" value={data.agency.ownerCapId} />
				</InspectorSection>

				<InspectorSection label="Balances">
					<div className="flex flex-col gap-1">
						{data.agency.balances.length === 0 ? (
							<EmptyRow message="Vault is empty." />
						) : (
							data.agency.balances.map(({ symbol, amount, usd }) => (
								<div
									key={symbol}
									className="flex items-center justify-between rounded border border-line bg-bg px-2.5 py-1.5 text-xs"
								>
									<span className="font-medium text-ink">
										{amount} {symbol}
									</span>
									{usd && (
										<span className="font-mono text-muted">${usd}</span>
									)}
								</div>
							))
						)}
					</div>
				</InspectorSection>
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-4">
			<p className="text-xs text-muted">{AGENCY_DESCRIPTION}</p>

			{deploying && <DeployingNotice />}

			<InspectorSection
				label="Initial Deposits"
				onAdd={canAdd ? addDeposit : undefined}
			>
				<div className={cn(deploying && "pointer-events-none opacity-50")}>
					{deposits.length === 0 ? (
						<EmptyRow message="No deposits yet. Agents will need funds in the vault to act at runtime." />
					) : (
						<div className="flex flex-col gap-2">
							{deposits.map((row, i) => (
								<DepositRow
									key={row.coinKey}
									row={row}
									taken={taken}
									disabled={deploying}
									onChange={(p) =>
										setDeposits(
											deposits.map((d, idx) =>
												idx === i ? { ...d, ...p } : d,
											),
										)
									}
									onRemove={() =>
										setDeposits(deposits.filter((_, idx) => idx !== i))
									}
								/>
							))}
						</div>
					)}
				</div>
			</InspectorSection>

			{data.errorMessage && <ErrorBanner message={data.errorMessage} />}
		</div>
	);
}

interface RowProps {
	row: DraftAgencyInitialDeposit;
	taken: Set<CoinKey>;
	disabled: boolean;
	onChange: (patch: Partial<DraftAgencyInitialDeposit>) => void;
	onRemove: () => void;
}

function DepositRow({ row, taken, disabled, onChange, onRemove }: RowProps) {
	const options = ALL_COINS.filter((k) => k === row.coinKey || !taken.has(k));

	return (
		<div className="flex items-center gap-1.5 rounded border border-line bg-bg px-2 py-1.5">
			<select
				value={row.coinKey}
				disabled={disabled}
				onChange={(e) => onChange({ coinKey: e.target.value as CoinKey })}
				className="bg-bg text-xs text-ink outline-none"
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
				disabled={disabled}
				onChange={(e) => onChange({ amount: e.target.value })}
				className="min-w-0 flex-1 bg-bg text-right font-mono text-xs text-ink outline-none placeholder:text-muted"
			/>

			<button
				type="button"
				onClick={onRemove}
				disabled={disabled}
				className="rounded p-0.5 text-muted transition-all hover:bg-black/10 hover:text-ink disabled:opacity-40"
			>
				<HugeiconsIcon icon={Cancel01Icon} className="h-3 w-3" strokeWidth={2.5} />
			</button>
		</div>
	);
}
