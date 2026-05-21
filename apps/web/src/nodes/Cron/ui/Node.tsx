"use client";

import { memo } from "react";
import { Position, type Node, type NodeProps } from "@xyflow/react";
import { Clock01Icon } from "@hugeicons/core-free-icons";

import { NodeCard } from "@/canvas/ui/shared/NodeCard";
import { LabeledHandle } from "@/canvas/ui/shared/LabeledHandle";
import type { CronNodeData } from "..";

type NodeType = Node<CronNodeData, "cron">;

function CronNodeImpl({ data, selected }: NodeProps<NodeType>) {
	const summary =
		data.every > 0
			? `Every ${data.every} ${data.unit}${data.every === 1 ? "" : "s"}`
			: "Not configured";

	return (
		<NodeCard
			variant="trigger"
			kindLabel="Cron"
			icon={Clock01Icon}
			label={data.label}
			selected={selected}
			statusVariant={data.state === "deployed" ? "warning" : "neutral"}
			statusState={data.state === "deployed" ? "pulse" : "offline"}
			handles={
				<LabeledHandle
					type="source"
					position={Position.Right}
					label="fire"
					tone={data.state === "deployed" ? "accent" : "muted"}
				/>
			}
		>
			{summary}
		</NodeCard>
	);
}

export default memo(CronNodeImpl);
