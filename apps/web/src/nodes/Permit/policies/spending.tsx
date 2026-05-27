"use client";

import type { CoinKey } from "@/config";
import {
	ALL_COINS, WINDOW_PERIODS, DEFAULT_PER_TX, DEFAULT_WINDOW_MAX,
	selectCls, blockCardCls, RowLabel, RemoveBtn, AddLink, NumInput,
} from "./shared";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface WindowForm {
	max: number;
	resetMs: number;
}

export interface CoinPolicyForm {
	coinKey: CoinKey;
	perTxMax: number;
	windows: WindowForm[];
}

export interface CoinConfigForm {
	coinPolicies: CoinPolicyForm[];
}

export function defaultCoinConfig(): CoinConfigForm {
	return { coinPolicies: [] };
}

export const SPENDING_DESCRIPTION =
	"Cap how much the agent can withdraw directly from the vault.";

// ─── Form ─────────────────────────────────────────────────────────────────────

export function SpendingForm({
	config,
	onChange,
}: {
	config: CoinConfigForm;
	onChange: (c: CoinConfigForm) => void;
}) {
	const coins = config.coinPolicies;
	const taken = new Set(coins.map((c) => c.coinKey));

	const setCoin = (i: number, patch: Partial<CoinPolicyForm>) =>
		onChange({
			...config,
			coinPolicies: coins.map((c, idx) => (idx === i ? { ...c, ...patch } : c)),
		});

	return (
		<div className="flex flex-col gap-3">
			{coins.map((coin, i) => (
				<div key={coin.coinKey} className={blockCardCls}>
					{/* Coin header */}
					<div className="flex items-center gap-1.5">
						<select
							value={coin.coinKey}
							onChange={(e) => setCoin(i, { coinKey: e.target.value as CoinKey })}
							className={selectCls}
						>
							{ALL_COINS.filter((k) => k === coin.coinKey || !taken.has(k)).map((k) => (
								<option key={k} value={k}>{k}</option>
							))}
						</select>
						<div className="flex-1" />
						<RemoveBtn
							onClick={() => onChange({ ...config, coinPolicies: coins.filter((_, idx) => idx !== i) })}
						/>
					</div>

					{/* Per-transaction limit */}
					<div className="flex items-center gap-2">
						<RowLabel>Per transaction</RowLabel>
						<div className="flex-1" />
						<NumInput value={coin.perTxMax} onChange={(n) => setCoin(i, { perTxMax: n })} />
					</div>

					{/* Time-window limits */}
					{coin.windows.map((w, wi) => (
						<div key={wi} className="flex items-center gap-2">
							<RowLabel>Per</RowLabel>
							<select
								value={w.resetMs}
								onChange={(e) =>
									setCoin(i, {
										windows: coin.windows.map((ww, idx) =>
											idx === wi ? { ...ww, resetMs: Number(e.target.value) } : ww
										),
									})
								}
								className={selectCls}
							>
								{WINDOW_PERIODS.map((p) => (
									<option key={p.ms} value={p.ms}>{p.label}</option>
								))}
							</select>
							<div className="flex-1" />
							<NumInput
								value={w.max}
								onChange={(n) =>
									setCoin(i, {
										windows: coin.windows.map((ww, idx) =>
											idx === wi ? { ...ww, max: n } : ww
										),
									})
								}
							/>
							<RemoveBtn
								onClick={() => setCoin(i, { windows: coin.windows.filter((_, idx) => idx !== wi) })}
							/>
						</div>
					))}

					<AddLink
						label="time limit"
						onClick={() =>
							setCoin(i, {
								windows: [
									...coin.windows,
									{ max: DEFAULT_WINDOW_MAX, resetMs: WINDOW_PERIODS[1].ms },
								],
							})
						}
					/>
				</div>
			))}

			{ALL_COINS.some((k) => !taken.has(k)) && (
				<AddLink
					label="coin"
					onClick={() => {
						const firstFree = ALL_COINS.find((k) => !taken.has(k));
						if (!firstFree) return;
						onChange({
							...config,
							coinPolicies: [
								...coins,
								{ coinKey: firstFree, perTxMax: DEFAULT_PER_TX, windows: [] },
							],
						});
					}}
				/>
			)}
		</div>
	);
}
