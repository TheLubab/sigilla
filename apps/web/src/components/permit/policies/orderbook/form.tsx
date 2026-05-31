"use client";

import type { PoolKey } from "../shared";
import {
	ALL_POOLS, SIDE_OPTIONS, DEFAULT_ORDER_QTY,
	poolLabel, selectCls, blockCardCls,
	SubLabel, RowLabel, RemoveBtn, NumInput, ListEditor,
} from "../shared";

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

// ─── Form ─────────────────────────────────────────────────────────────────────

export function OrderbookForm({
	config, onChange,
}: {
	config: OrderbookConfigForm;
	onChange: (c: OrderbookConfigForm) => void;
}) {
	const pools = config.poolPolicies;
	const takenPools = new Set(pools.map((p) => p.poolKey));
	const firstFreePool = ALL_POOLS.find((k) => !takenPools.has(k));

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
					className="w-full rounded border border-base-200 bg-transparent px-1.5 py-0.5 font-mono text-xs text-base-900 outline-none focus:border-primary-500 placeholder:text-base-400"
				/>
				<div className="flex items-center gap-2">
					<RowLabel>Max open orders</RowLabel>
					<div className="flex-1" />
					<NumInput
						min={1}
						value={config.maxOpenOrders}
						onChange={(maxOpenOrders) => onChange({ ...config, maxOpenOrders })}
					/>
				</div>
			</div>

			{/* Trading rules */}
			<div className="flex flex-col gap-2">
				<SubLabel label="Trading rules" />
				<ListEditor
					items={pools}
					setItems={(poolPolicies) => onChange({ ...config, poolPolicies })}
					keyOf={(p) => p.poolKey}
					addLabel="pair"
					canAdd={!!firstFreePool}
					onAdd={() =>
						onChange({
							...config,
							poolPolicies: [
								...pools,
								{
									poolKey: firstFreePool!,
									maxOrderQuantity: DEFAULT_ORDER_QTY,
									allowedSides: 0,
									requirePostOnly: false,
									requirePayWithDeep: true,
								},
							],
						})
					}
					renderItem={(pool, setPool, removePool) => (
						<div className={blockCardCls}>
							<div className="flex items-center gap-1.5">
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
								<RemoveBtn onClick={removePool} />
							</div>
							<div className="flex items-center gap-2">
								<RowLabel>Max per order</RowLabel>
								<div className="flex-1" />
								<NumInput
									min={1}
									value={pool.maxOrderQuantity}
									onChange={(maxOrderQuantity) => setPool({ ...pool, maxOrderQuantity })}
								/>
							</div>
							<div className="flex items-center gap-2">
								<RowLabel>Direction</RowLabel>
								<div className="flex-1" />
								<select
									value={pool.allowedSides}
									onChange={(e) => setPool({ ...pool, allowedSides: Number(e.target.value) as 0 | 1 | 2 })}
									className={selectCls}
								>
									{SIDE_OPTIONS.map((o) => (
										<option key={o.value} value={o.value}>{o.label}</option>
									))}
								</select>
							</div>
							<label
								className="flex cursor-pointer items-center gap-1.5 text-xs text-base-500"
								title="Orders that rest on the book provide liquidity; agent never takes liquidity (and never pays taker fees)."
							>
								<input
									type="checkbox"
									checked={pool.requirePostOnly}
									onChange={(e) => setPool({ ...pool, requirePostOnly: e.target.checked })}
									className="h-3 w-3"
								/>
								<span>Only resting orders</span>
							</label>
							<label
								className="flex cursor-pointer items-center gap-1.5 text-xs text-base-500"
								title="Paying fees in DEEP rather than the traded coin typically gets a discount."
							>
								<input
									type="checkbox"
									checked={pool.requirePayWithDeep}
									onChange={(e) => setPool({ ...pool, requirePayWithDeep: e.target.checked })}
									className="h-3 w-3"
								/>
								<span>Use DEEP for fee discount</span>
							</label>
						</div>
					)}
				/>
			</div>
		</div>
	);
}
