"use client";

import type { CoinKey, PoolKey } from "./shared";
import {
	ALL_COINS, ALL_POOLS, WINDOW_PERIODS,
	DEFAULT_PER_TX, DEFAULT_WINDOW_MAX,
	poolLabel, selectCls, blockCardCls,
	SubLabel, RowLabel, RemoveBtn, AddLink, NumInput,
} from "./shared";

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

export const QUICKSWAP_DESCRIPTION =
	"Let the agent swap tokens on Deepbook within limits.";

// ─── Form ─────────────────────────────────────────────────────────────────────

export function QuickswapForm({
	config,
	onChange,
}: {
	config: SwapConfigForm;
	onChange: (c: SwapConfigForm) => void;
}) {
	const pools = config.poolPolicies;
	const budgets = config.coinBudgets;
	const takenPools = new Set(pools.map((p) => p.poolKey));
	const takenCoins = new Set(budgets.map((b) => b.coinKey));

	const setPool = (i: number, patch: Partial<SwapPoolPolicyForm>) =>
		onChange({ ...config, poolPolicies: pools.map((p, idx) => (idx === i ? { ...p, ...patch } : p)) });

	const setBudget = (i: number, patch: Partial<SwapCoinBudgetForm>) =>
		onChange({ ...config, coinBudgets: budgets.map((b, idx) => (idx === i ? { ...b, ...patch } : b)) });

	return (
		<div className="flex flex-col gap-3">
			{/* Allowed pairs */}
			<div className="flex flex-col gap-1.5">
				<SubLabel label="Allowed pairs" />
				{pools.map((pool, i) => (
					<div key={pool.poolKey} className="flex items-center gap-2">
						<select
							value={pool.poolKey}
							onChange={(e) => setPool(i, { poolKey: e.target.value as PoolKey })}
							className={selectCls}
						>
							{ALL_POOLS.filter((k) => k === pool.poolKey || !takenPools.has(k)).map((k) => (
								<option key={k} value={k}>{poolLabel(k)}</option>
							))}
						</select>
						<div className="flex-1" />
						<NumInput value={pool.maxInPerTx} onChange={(n) => setPool(i, { maxInPerTx: n })} />
						<RemoveBtn
							onClick={() => onChange({ ...config, poolPolicies: pools.filter((_, idx) => idx !== i) })}
						/>
					</div>
				))}
				{ALL_POOLS.some((k) => !takenPools.has(k)) && (
					<AddLink
						label="pair"
						onClick={() => {
							const firstFree = ALL_POOLS.find((k) => !takenPools.has(k));
							if (!firstFree) return;
							onChange({
								...config,
								poolPolicies: [...pools, { poolKey: firstFree, maxInPerTx: DEFAULT_PER_TX }],
							});
						}}
					/>
				)}
			</div>

			{/* Swap-specific spending caps */}
			<div className="flex flex-col gap-2">
				<SubLabel
					label="Swap budget"
					info="Caps how much the agent can pour into swaps. Independent from the Spending policy."
				/>
				{budgets.map((budget, i) => (
					<div key={budget.coinKey} className={blockCardCls}>
						<div className="flex items-center gap-1.5">
							<select
								value={budget.coinKey}
								onChange={(e) => setBudget(i, { coinKey: e.target.value as CoinKey })}
								className={selectCls}
							>
								{ALL_COINS.filter((k) => k === budget.coinKey || !takenCoins.has(k)).map((k) => (
									<option key={k} value={k}>{k}</option>
								))}
							</select>
							<div className="flex-1" />
							<RemoveBtn
								onClick={() => onChange({ ...config, coinBudgets: budgets.filter((_, idx) => idx !== i) })}
							/>
						</div>
						<div className="flex items-center gap-2">
							<RowLabel>Per swap</RowLabel>
							<div className="flex-1" />
							<NumInput value={budget.perTxMax} onChange={(n) => setBudget(i, { perTxMax: n })} />
						</div>
						{budget.windows.map((w, wi) => (
							<div key={wi} className="flex items-center gap-2">
								<RowLabel>Per</RowLabel>
								<select
									value={w.resetMs}
									onChange={(e) =>
										setBudget(i, {
											windows: budget.windows.map((ww, idx) =>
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
										setBudget(i, {
											windows: budget.windows.map((ww, idx) =>
												idx === wi ? { ...ww, max: n } : ww
											),
										})
									}
								/>
								<RemoveBtn
									onClick={() => setBudget(i, { windows: budget.windows.filter((_, idx) => idx !== wi) })}
								/>
							</div>
						))}
						<AddLink
							label="time limit"
							onClick={() =>
								setBudget(i, {
									windows: [
										...budget.windows,
										{ max: DEFAULT_WINDOW_MAX, resetMs: WINDOW_PERIODS[1].ms },
									],
								})
							}
						/>
					</div>
				))}
				{ALL_COINS.some((k) => !takenCoins.has(k)) && (
					<AddLink
						label="coin"
						onClick={() => {
							const firstFree = ALL_COINS.find((k) => !takenCoins.has(k));
							if (!firstFree) return;
							onChange({
								...config,
								coinBudgets: [
									...budgets,
									{ coinKey: firstFree, perTxMax: DEFAULT_PER_TX, windows: [] },
								],
							});
						}}
					/>
				)}
			</div>

			{/* DEEP fee cap */}
			<div className="flex flex-col gap-1.5">
				<SubLabel label="DEEP fees" info="Deepbook charges trading fees in DEEP tokens." />
				<div className="flex items-center gap-2">
					<RowLabel>Max per swap</RowLabel>
					<div className="flex-1" />
					<NumInput
						value={config.maxDeepFeePerTx}
						onChange={(n) => onChange({ ...config, maxDeepFeePerTx: n })}
					/>
				</div>
			</div>
		</div>
	);
}
