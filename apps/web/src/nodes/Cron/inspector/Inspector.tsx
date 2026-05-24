"use client";

import type { Node } from "@xyflow/react";
import { useCanvas } from "@/canvas/useCanvas";
import { InspectorSection } from "@/canvas/ui/inspector/primitives";
import type { CronNodeData, CronUnit } from "..";

const DESCRIPTION = "Fires the principal at a fixed interval.";

const inputCls =
	"w-16 rounded border border-line bg-transparent px-1.5 py-0.5 text-right font-mono text-xs text-ink outline-none focus:border-accent";
const selectCls =
	"rounded border border-line bg-bg px-1.5 py-0.5 text-xs text-ink outline-none focus:border-accent";

function toNum(s: string) {
	const n = Number(s);
	return isNaN(n) ? 0 : n;
}

export function Inspector({ node }: { node: Node<CronNodeData, "cron"> }) {
	const patch = useCanvas((s) => s.patchNodeData);
	const { every, unit } = node.data;

	return (
		<div className="flex flex-col gap-4">
			<p className="text-xs text-muted">{DESCRIPTION}</p>

			<InspectorSection label="Schedule">
				<div className="flex items-center gap-2">
					<span className="text-xs text-muted">Every</span>
					<input
						type="number"
						inputMode="numeric"
						min={1}
						value={every === 0 ? "" : every}
						placeholder="1"
						onChange={(e) => patch(node.id, { every: toNum(e.target.value) })}
						className={inputCls}
					/>
					<select
						value={unit}
						onChange={(e) => patch(node.id, { unit: e.target.value as CronUnit })}
						className={selectCls}
					>
						<option value="minute">minute{every === 1 ? "" : "s"}</option>
						<option value="hour">hour{every === 1 ? "" : "s"}</option>
						<option value="day">day{every === 1 ? "" : "s"}</option>
					</select>
				</div>
			</InspectorSection>
		</div>
	);
}
