"use client";

import type { Node } from "@xyflow/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";

import { useCanvas } from "@/canvas/useCanvas";
import { InspectorSection } from "@/canvas/ui/inspector/primitives";

import {
	STRATEGIES,
	type DcaParams,
	type GridParams,
	type RebalanceParams,
	type StrategyAgentNodeData,
	type StrategyKind,
} from "..";

const DESCRIPTION =
	"A pre-built on-chain strategy. Deterministic — no AI. Pick a template and tune the parameters.";

const inputCls =
	"w-20 rounded border border-line bg-transparent px-1.5 py-0.5 text-right font-mono text-xs text-ink outline-none focus:border-accent";
const selectCls =
	"rounded border border-line bg-bg px-1.5 py-0.5 text-xs text-ink outline-none focus:border-accent";

const PAIRS = ["SUI/DBUSDC", "DEEP/SUI", "DEEP/DBUSDC", "DBUSDT/DBUSDC", "DBTC/DBUSDC"];

function toNum(s: string) {
	const n = Number(s);
	return isNaN(n) ? 0 : n;
}

export function Inspector({
	node,
}: {
	node: Node<StrategyAgentNodeData, "strategy-agent">;
}) {
	const patch = useCanvas((s) => s.patchNodeData);
	const { strategy, dca, grid, rebalance } = node.data;

	const setStrategy = (k: StrategyKind) => patch(node.id, { strategy: k });
	const setDca = (next: Partial<DcaParams>) =>
		patch(node.id, { dca: { ...dca, ...next } });
	const setGrid = (next: Partial<GridParams>) =>
		patch(node.id, { grid: { ...grid, ...next } });
	const setRebalance = (next: Partial<RebalanceParams>) =>
		patch(node.id, { rebalance: { ...rebalance, ...next } });

	return (
		<div className="flex flex-col gap-4">
			<p className="text-xs text-muted">{DESCRIPTION}</p>

			<InspectorSection
				label="Strategy"
				info="Switching strategies clears the previous strategy's parameters."
			>
				<select
					value={strategy}
					onChange={(e) => setStrategy(e.target.value as StrategyKind)}
					className="w-full rounded border border-line bg-bg px-2 py-1 text-xs text-ink outline-none focus:border-accent"
				>
					{STRATEGIES.map((s) => (
						<option key={s.key} value={s.key}>
							{s.label}
						</option>
					))}
				</select>
				<p className="text-[10.5px] leading-snug text-muted/80">
					{STRATEGIES.find((s) => s.key === strategy)?.blurb}
				</p>
			</InspectorSection>

			{strategy === "dca" && (
				<InspectorSection label="DCA parameters">
					<div className="flex items-center gap-2">
						<span className="text-xs text-muted">Pair</span>
						<div className="flex-1" />
						<select
							value={dca.pair}
							onChange={(e) => setDca({ pair: e.target.value })}
							className={selectCls}
						>
							{PAIRS.map((p) => (
								<option key={p} value={p}>{p}</option>
							))}
						</select>
					</div>
					<div className="flex items-center gap-2">
						<span className="text-xs text-muted">Per tick</span>
						<div className="flex-1" />
						<input
							type="number"
							inputMode="decimal"
							value={dca.perTickAmount === 0 ? "" : dca.perTickAmount}
							placeholder="0"
							onChange={(e) => setDca({ perTickAmount: toNum(e.target.value) })}
							className={inputCls}
						/>
					</div>
				</InspectorSection>
			)}

			{strategy === "grid-maker" && (
				<InspectorSection label="Grid parameters">
					<div className="flex items-center gap-2">
						<span className="text-xs text-muted">Pair</span>
						<div className="flex-1" />
						<select
							value={grid.pair}
							onChange={(e) => setGrid({ pair: e.target.value })}
							className={selectCls}
						>
							{PAIRS.map((p) => (
								<option key={p} value={p}>{p}</option>
							))}
						</select>
					</div>
					<div className="flex items-center gap-2">
						<span className="text-xs text-muted">Grid count</span>
						<div className="flex-1" />
						<input
							type="number"
							inputMode="numeric"
							value={grid.gridCount === 0 ? "" : grid.gridCount}
							placeholder="0"
							onChange={(e) => setGrid({ gridCount: toNum(e.target.value) })}
							className={inputCls}
						/>
					</div>
					<div className="flex items-center gap-2">
						<span className="text-xs text-muted">Step %</span>
						<div className="flex-1" />
						<input
							type="number"
							inputMode="decimal"
							value={grid.stepPercent === 0 ? "" : grid.stepPercent}
							placeholder="0"
							onChange={(e) => setGrid({ stepPercent: toNum(e.target.value) })}
							className={inputCls}
						/>
					</div>
				</InspectorSection>
			)}

			{strategy === "rebalance" && (
				<InspectorSection
					label="Target weights"
					info="Total should add up to 100%. Rebalances back to weights when drift exceeds the threshold."
					onAdd={() =>
						setRebalance({
							weights: [...rebalance.weights, { coin: "SUI", pct: 0 }],
						})
					}
				>
					<div className="flex flex-col gap-1.5">
						{rebalance.weights.map((w, i) => (
							<div key={i} className="flex items-center gap-1.5">
								<input
									type="text"
									value={w.coin}
									onChange={(e) =>
										setRebalance({
											weights: rebalance.weights.map((ww, idx) =>
												idx === i ? { ...ww, coin: e.target.value } : ww,
											),
										})
									}
									className="w-16 rounded border border-line bg-transparent px-1.5 py-0.5 font-mono text-xs text-ink outline-none focus:border-accent"
								/>
								<div className="flex-1" />
								<input
									type="number"
									inputMode="decimal"
									value={w.pct === 0 ? "" : w.pct}
									placeholder="0"
									onChange={(e) =>
										setRebalance({
											weights: rebalance.weights.map((ww, idx) =>
												idx === i ? { ...ww, pct: toNum(e.target.value) } : ww,
											),
										})
									}
									className={inputCls}
								/>
								<span className="text-[10px] text-muted">%</span>
								<button
									type="button"
									onClick={() =>
										setRebalance({
											weights: rebalance.weights.filter((_, idx) => idx !== i),
										})
									}
									className="shrink-0 rounded p-0.5 text-muted transition-colors hover:text-danger"
								>
									<HugeiconsIcon
										icon={Cancel01Icon}
										className="h-3 w-3"
										strokeWidth={2.5}
									/>
								</button>
							</div>
						))}
						<div className="mt-1 flex items-center gap-2">
							<span className="text-xs text-muted">Drift threshold</span>
							<div className="flex-1" />
							<input
								type="number"
								inputMode="decimal"
								value={
									rebalance.driftThresholdPct === 0
										? ""
										: rebalance.driftThresholdPct
								}
								placeholder="0"
								onChange={(e) =>
									setRebalance({ driftThresholdPct: toNum(e.target.value) })
								}
								className={inputCls}
							/>
							<span className="text-[10px] text-muted">%</span>
						</div>
					</div>
				</InspectorSection>
			)}
		</div>
	);
}
