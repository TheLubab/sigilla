"use client";

import { memo } from "react";
import { Position, type Node, type NodeProps } from "@xyflow/react";
import { Analytics01Icon } from "@hugeicons/core-free-icons";

import { NodeCard } from "@/canvas/ui/shared/NodeCard";
import { LabeledHandle } from "@/canvas/ui/shared/LabeledHandle";
import { STRATEGIES, type StrategyAgentNodeData } from "..";

type NodeType = Node<StrategyAgentNodeData, "strategy-agent">;

function StrategyAgentNodeImpl({ data, selected }: NodeProps<NodeType>) {
	const label =
		STRATEGIES.find((s) => s.key === data.strategy)?.label ?? "Strategy";

	return (
		<NodeCard
			kindLabel="Strategy"
			icon={Analytics01Icon}
			label={data.label}
			selected={selected}
			statusVariant={data.state === "deployed" ? "success" : "neutral"}
			statusState={data.state === "deployed" ? "pulse" : "offline"}
			handles={
				<>
					<LabeledHandle
						type="target"
						id="cap"
						position={Position.Top}
						label="cap"
					/>
					<LabeledHandle
						type="target"
						id="trigger"
						position={Position.Left}
						label="trigger"
					/>
				</>
			}
		>
			{label}
		</NodeCard>
	);
}

export default memo(StrategyAgentNodeImpl);
