"use client";

import type { Node } from "@xyflow/react";
import { useCanvas } from "@/canvas/useCanvas";
import { InspectorSection } from "@/canvas/ui/inspector/primitives";
import {
	ORACLE_PAIRS,
	type Comparator,
	type OracleNodeData,
	type OraclePair,
} from "..";

const DESCRIPTION =
	"Fires when a Pyth price feed crosses the threshold you set.";

const inputCls =
	"w-20 rounded border border-line bg-transparent px-1.5 py-0.5 text-right font-mono text-xs text-ink outline-none focus:border-accent";
const selectCls =
	"rounded border border-line bg-bg px-1.5 py-0.5 text-xs text-ink outline-none focus:border-accent";

function toNum(s: string) {
	const n = Number(s);
	return isNaN(n) ? 0 : n;
}

export function Inspector({
	node,
}: {
	node: Node<OracleNodeData, "oracle">;
}) {
	const patch = useCanvas((s) => s.patchNodeData);
	const { pair, comparator, threshold } = node.data;

	return (
		<div className="flex flex-col gap-4">
			<p className="text-xs text-muted">{DESCRIPTION}</p>

			<InspectorSection
				label="Condition"
				info="The trigger evaluates on each oracle update. 'Crosses' fires only on the transition tick."
			>
				<div className="flex items-center gap-2">
					<span className="text-xs text-muted">Pair</span>
					<div className="flex-1" />
					<select
						value={pair}
						onChange={(e) =>
							patch(node.id, { pair: e.target.value as OraclePair })
						}
						className={selectCls}
					>
						{ORACLE_PAIRS.map((p) => (
							<option key={p} value={p}>{p}</option>
						))}
					</select>
				</div>
				<div className="flex items-center gap-2">
					<span className="text-xs text-muted">When</span>
					<div className="flex-1" />
					<select
						value={comparator}
						onChange={(e) =>
							patch(node.id, { comparator: e.target.value as Comparator })
						}
						className={selectCls}
					>
						<option value="above">goes above</option>
						<option value="below">drops below</option>
						<option value="crosses">crosses</option>
					</select>
				</div>
				<div className="flex items-center gap-2">
					<span className="text-xs text-muted">Threshold</span>
					<div className="flex-1" />
					<input
						type="number"
						inputMode="decimal"
						value={threshold === 0 ? "" : threshold}
						placeholder="0"
						onChange={(e) => patch(node.id, { threshold: toNum(e.target.value) })}
						className={inputCls}
					/>
					<span className="text-[10px] text-muted">USD</span>
				</div>
			</InspectorSection>
		</div>
	);
}
