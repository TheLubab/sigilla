"use client";

import type { CoinKey } from "@sigil/config";
import type { PoolKey } from "../shared";
import {
	ALL_COINS, ALL_POOLS, WINDOW_PERIODS,
	DEFAULT_PER_TX, DEFAULT_WINDOW_MAX,
	poolLabel, selectCls, blockCardCls,
	SubLabel, RowLabel, RemoveBtn, NumInput, ListEditor,
} from "../shared";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface SwapPoolPolicyForm {
	poolKey: PoolKey;
	maxInPerTx: number;
}

export interface SwapCoinBudgetForm {
	coinKey: CoinKey;
	perTxMax: number;
	windows: { max: number; resetMs: number }[];
}

export interface SwapConfigForm {
	poolPolicies: SwapPoolPolicyForm[];
	coinBudgets: SwapCoinBudgetForm[];
	maxDeepFeePerTx: number;
}

export function defaultSwapConfig(): SwapConfigForm {
	return { poolPolicies: [], coinBudgets: [], maxDeepFeePerTx: 1 };
}

// ─── Form ─────────────────────────────────────────────────────────────────────

export function QuickswapForm({
	config, onChange,
}: {
	config: SwapConfigForm;
	onChange: (c: SwapConfigForm) => void;
}) {
	const pools = config.poolPolicies;
	const budgets = config.coinBudgets;
	const takenPools = new Set(pools.map((p) => p.poolKey));
	const takenCoins = new Set(budgets.map((b) => b.coinKey));
	const firstFreePool = ALL_POOLS.find((k) => !takenPools.has(k));
	const firstFreeCoin = ALL_COINS.find((k) => !takenCoins.has(k));

	return (
		<div className="flex flex-col gap-3">
			{/* Allowed pairs */}
			<div className="flex flex-col gap-1.5">
				<SubLabel label="Allowed pairs" />
				<ListEditor
					items={pools}
					setItems={(poolPolicies) => onChange({ ...config, poolPolicies })}
					keyOf={(p) => p.poolKey}
					addLabel="pair"
					canAdd={!!firstFreePool}
					onAdd={() =>
						onChange({
							...config,
							poolPolicies: [...pools, { poolKey: firstFreePool!, maxInPerTx: DEFAULT_PER_TX }],
						})
					}
					renderItem={(pool, setPool, removePool) => (
						<div className="flex items-center gap-2">
							<select
								value={pool.poolKey}
								onChange={(e) => setPool({ ...pool, poolKey: e.target.value as PoolKey })}
								className={selectCls}
							>
								{ALL_POOLS.filter((k) => k === pool.poolKey || !takenPools.has(k)).map((k) => (
									<option key={k} value={k}>{poolLabel(k)}</option>
								))}
							</select>
							<div className="flex-1" />
							<NumInput value={pool.maxInPerTx} onChange={(maxInPerTx) => setPool({ ...pool, maxInPerTx })} />
							<RemoveBtn onClick={removePool} />
						</div>
					)}
				/>
			</div>

			{/* Swap-specific spending caps */}
			<div className="flex flex-col gap-2">
				<SubLabel
					label="Swap budget"
					info="Caps how much the agent can pour into swaps. Independent from the Spending policy."
				/>
				<ListEditor
					items={budgets}
					setItems={(coinBudgets) => onChange({ ...config, coinBudgets })}
					keyOf={(b) => b.coinKey}
					addLabel="coin"
					canAdd={!!firstFreeCoin}
					onAdd={() =>
						onChange({
							...config,
							coinBudgets: [
								...budgets,
								{ coinKey: firstFreeCoin!, perTxMax: DEFAULT_PER_TX, windows: [] },
							],
						})
					}
					renderItem={(budget, setBudget, removeBudget) => (
						<div className={blockCardCls}>
							<div className="flex items-center gap-1.5">
								<select
									value={budget.coinKey}
									onChange={(e) => setBudget({ ...budget, coinKey: e.target.value as CoinKey })}
									className={selectCls}
								>
									{ALL_COINS.filter((k) => k === budget.coinKey || !takenCoins.has(k)).map((k) => (
										<option key={k} value={k}>{k}</option>
									))}
								</select>
								<div className="flex-1" />
								<RemoveBtn onClick={removeBudget} />
							</div>
							<div className="flex items-center gap-2">
								<RowLabel>Per swap</RowLabel>
								<div className="flex-1" />
								<NumInput value={budget.perTxMax} onChange={(perTxMax) => setBudget({ ...budget, perTxMax })} />
							</div>

							<ListEditor
								items={budget.windows}
								setItems={(windows) => setBudget({ ...budget, windows })}
								keyOf={(_, i) => i}
								addLabel="time limit"
								canAdd
								onAdd={() =>
									setBudget({
										...budget,
										windows: [
											...budget.windows,
											{ max: DEFAULT_WINDOW_MAX, resetMs: WINDOW_PERIODS[1].ms },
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
											{WINDOW_PERIODS.map((p) => (
												<option key={p.ms} value={p.ms}>{p.label}</option>
											))}
										</select>
										<div className="flex-1" />
										<NumInput value={w.max} onChange={(max) => setW({ ...w, max })} />
										<RemoveBtn onClick={removeW} />
									</div>
								)}
							/>
						</div>
					)}
				/>
			</div>

			{/* DEEP fee cap */}
			<div className="flex flex-col gap-1.5">
				<SubLabel label="DEEP fees" info="Deepbook charges trading fees in DEEP tokens." />
				<div className="flex items-center gap-2">
					<RowLabel>Max per swap</RowLabel>
					<div className="flex-1" />
					<NumInput
						value={config.maxDeepFeePerTx}
						onChange={(maxDeepFeePerTx) => onChange({ ...config, maxDeepFeePerTx })}
					/>
				</div>
			</div>
		</div>
	);
}
