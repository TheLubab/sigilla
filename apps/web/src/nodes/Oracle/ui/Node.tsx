"use client";

import { memo } from "react";
import { Position, type Node, type NodeProps } from "@xyflow/react";
import { Activity01Icon } from "@hugeicons/core-free-icons";

import { NodeCard } from "@/canvas/ui/shared/NodeCard";
import { LabeledHandle } from "@/canvas/ui/shared/LabeledHandle";
import type { OracleNodeData } from "..";

type NodeType = Node<OracleNodeData, "oracle">;

const SYMBOL: Record<OracleNodeData["comparator"], string> = {
	above: ">",
	below: "<",
	crosses: "↕",
};

function OracleNodeImpl({ data, selected }: NodeProps<NodeType>) {
	const baseSymbol = data.pair.split("/")[0];
	const summary = `${baseSymbol} ${SYMBOL[data.comparator]} $${data.threshold}`;

	return (
		<NodeCard
			variant="trigger"
			kindLabel="Price Oracle"
			icon={Activity01Icon}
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
			<span className="font-mono">{summary}</span>
		</NodeCard>
	);
}

export default memo(OracleNodeImpl);
