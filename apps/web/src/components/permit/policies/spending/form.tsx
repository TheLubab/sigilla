"use client";

import type { CoinKey } from "@sigil/config";
import {
	ALL_COINS, WINDOW_PERIODS, DEFAULT_PER_TX, DEFAULT_WINDOW_MAX,
	selectCls, blockCardCls, RowLabel, RemoveBtn, NumInput, ListEditor,
} from "../shared";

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

// ─── Form ─────────────────────────────────────────────────────────────────────

export function SpendingForm({
	config, onChange,
}: {
	config: CoinConfigForm;
	onChange: (c: CoinConfigForm) => void;
}) {
	const coins = config.coinPolicies;
	const taken = new Set(coins.map((c) => c.coinKey));
	const firstFree = ALL_COINS.find((k) => !taken.has(k));

	return (
		<ListEditor
			items={coins}
			setItems={(coinPolicies) => onChange({ ...config, coinPolicies })}
			keyOf={(c) => c.coinKey}
			addLabel="coin"
			canAdd={!!firstFree}
			onAdd={() =>
				onChange({
					...config,
					coinPolicies: [...coins, { coinKey: firstFree!, perTxMax: DEFAULT_PER_TX, windows: [] }],
				})
			}
			renderItem={(coin, setCoin, removeCoin) => {
				const takenPeriods = new Set(coin.windows.map((w) => w.resetMs));
				const firstFreePeriod = WINDOW_PERIODS.find((p) => !takenPeriods.has(p.ms));
				return (
					<div className={blockCardCls}>
						<div className="flex items-center gap-1.5">
							<select
								value={coin.coinKey}
								onChange={(e) => setCoin({ ...coin, coinKey: e.target.value as CoinKey })}
								className={selectCls}
							>
								{ALL_COINS.filter((k) => k === coin.coinKey || !taken.has(k)).map((k) => (
									<option key={k} value={k}>{k}</option>
								))}
							</select>
							<div className="flex-1" />
							<RemoveBtn onClick={removeCoin} />
						</div>

						<div className="flex items-center gap-2">
							<RowLabel>Per transaction</RowLabel>
							<div className="flex-1" />
							<NumInput min={1} value={coin.perTxMax} onChange={(perTxMax) => setCoin({ ...coin, perTxMax })} />
						</div>

						<ListEditor
							items={coin.windows}
							setItems={(windows) => setCoin({ ...coin, windows })}
							keyOf={(_, i) => i}
							addLabel="time limit"
							canAdd={coin.windows.length < WINDOW_PERIODS.length}
							onAdd={() =>
								setCoin({
									...coin,
									windows: [
										...coin.windows,
										{ max: DEFAULT_WINDOW_MAX, resetMs: firstFreePeriod!.ms },
									],
								})
							}
							renderItem={(w, setW, removeW) => (
								<div className="flex items-center gap-2">
									<RowLabel>Per</RowLabel>
									<select
										value={w.resetMs}
										onChange={(e) => setW({ ...w, resetMs: Number(e.target.value) })}
										className={selectCls}
									>
										{WINDOW_PERIODS.filter((p) => p.ms === w.resetMs || !takenPeriods.has(p.ms)).map((p) => (
											<option key={p.ms} value={p.ms}>{p.label}</option>
										))}
									</select>
									<div className="flex-1" />
									<NumInput min={1} value={w.max} onChange={(max) => setW({ ...w, max })} />
									<RemoveBtn onClick={removeW} />
								</div>
							)}
						/>
					</div>
				);
			}}
		/>
	);
}
