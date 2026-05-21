"use client";

import type { PoolKey } from "./shared";
import {
	ALL_POOLS, SIDE_OPTIONS, DEFAULT_ORDER_QTY,
	poolLabel, selectCls, blockCardCls,
	SubLabel, RowLabel, RemoveBtn, AddLink, NumInput,
} from "./shared";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface OrderbookPoolPolicyForm {
	poolKey: PoolKey;
	maxOrderQuantity: number;
	allowedSides: 0 | 1 | 2;
	requirePostOnly: boolean;
	requirePayWithDeep: boolean;
}

export interface OrderbookConfigForm {
	balanceManagerId: string;
	maxOpenOrders: number;
	poolPolicies: OrderbookPoolPolicyForm[];
}

export function defaultOrderbookConfig(): OrderbookConfigForm {
	return { balanceManagerId: "", maxOpenOrders: 5, poolPolicies: [] };
}

export const ORDERBOOK_DESCRIPTION =
	"Let the agent place limit orders on Deepbook through a Balance Manager you own.";

// ─── Form ─────────────────────────────────────────────────────────────────────

export function OrderbookForm({
	config,
	onChange,
}: {
	config: OrderbookConfigForm;
	onChange: (c: OrderbookConfigForm) => void;
}) {
	const pools = config.poolPolicies;
	const takenPools = new Set(pools.map((p) => p.poolKey));

	const setPool = (i: number, patch: Partial<OrderbookPoolPolicyForm>) =>
		onChange({ ...config, poolPolicies: pools.map((p, idx) => (idx === i ? { ...p, ...patch } : p)) });

	return (
		<div className="flex flex-col gap-3">
			{/* Balance Manager */}
			<div className="flex flex-col gap-1.5">
				<SubLabel
					label="Balance Manager"
					info="A Deepbook account that holds settled funds and open orders. The agent acts through it but can't withdraw from it."
				/>
				<input
					type="text"
					value={config.balanceManagerId}
					onChange={(e) => onChange({ ...config, balanceManagerId: e.target.value })}
					placeholder="0x…"
					className="w-full rounded border border-line bg-transparent px-1.5 py-0.5 font-mono text-xs text-ink outline-none focus:border-accent placeholder:text-muted/50"
				/>
				<div className="flex items-center gap-2">
					<RowLabel>Max open orders</RowLabel>
					<div className="flex-1" />
					<NumInput
						value={config.maxOpenOrders}
						onChange={(n) => onChange({ ...config, maxOpenOrders: n })}
					/>
				</div>
			</div>

			{/* Trading rules */}
			<div className="flex flex-col gap-2">
				<SubLabel label="Trading rules" />
				{pools.map((pool, i) => (
					<div key={pool.poolKey} className={blockCardCls}>
						{/* Pair header */}
						<div className="flex items-center gap-1.5">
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
							<RemoveBtn
								onClick={() => onChange({ ...config, poolPolicies: pools.filter((_, idx) => idx !== i) })}
							/>
						</div>
						{/* Max per order */}
						<div className="flex items-center gap-2">
							<RowLabel>Max per order</RowLabel>
							<div className="flex-1" />
							<NumInput value={pool.maxOrderQuantity} onChange={(n) => setPool(i, { maxOrderQuantity: n })} />
						</div>
						{/* Direction */}
						<div className="flex items-center gap-2">
							<RowLabel>Direction</RowLabel>
							<div className="flex-1" />
							<select
								value={pool.allowedSides}
								onChange={(e) => setPool(i, { allowedSides: Number(e.target.value) as 0 | 1 | 2 })}
								className={selectCls}
							>
								{SIDE_OPTIONS.map((o) => (
									<option key={o.value} value={o.value}>{o.label}</option>
								))}
							</select>
						</div>
						{/* Flags */}
						<label
							className="flex cursor-pointer items-center gap-1.5 text-xs text-muted"
							title="Orders that rest on the book provide liquidity; agent never takes liquidity (and never pays taker fees)."
						>
							<input
								type="checkbox"
								checked={pool.requirePostOnly}
								onChange={(e) => setPool(i, { requirePostOnly: e.target.checked })}
								className="h-3 w-3"
							/>
							<span>Only resting orders</span>
						</label>
						<label
							className="flex cursor-pointer items-center gap-1.5 text-xs text-muted"
							title="Paying fees in DEEP rather than the traded coin typically gets a discount."
						>
							<input
								type="checkbox"
								checked={pool.requirePayWithDeep}
								onChange={(e) => setPool(i, { requirePayWithDeep: e.target.checked })}
								className="h-3 w-3"
							/>
							<span>Use DEEP for fee discount</span>
						</label>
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
								poolPolicies: [
									...pools,
									{
										poolKey: firstFree,
										maxOrderQuantity: DEFAULT_ORDER_QTY,
										allowedSides: 0,
										requirePostOnly: false,
										requirePayWithDeep: true,
									},
								],
							});
						}}
					/>
				)}
			</div>
		</div>
	);
}
