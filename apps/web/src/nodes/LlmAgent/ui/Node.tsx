"use client";

import { memo } from "react";
import { Position, type Node, type NodeProps } from "@xyflow/react";
import { AiBrain01Icon } from "@hugeicons/core-free-icons";

import { NodeCard } from "@/canvas/ui/shared/NodeCard";
import { LabeledHandle } from "@/canvas/ui/shared/LabeledHandle";
import { LLM_MODELS, type LlmAgentNodeData } from "..";

type NodeType = Node<LlmAgentNodeData, "llm-agent">;

function LlmAgentNodeImpl({ data, selected }: NodeProps<NodeType>) {
	const modelLabel =
		LLM_MODELS.find((m) => m.key === data.model)?.label ?? "Pick a model";

	return (
		<NodeCard
			kindLabel="LLM Agent"
			icon={AiBrain01Icon}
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
			{modelLabel}
		</NodeCard>
	);
}

export default memo(LlmAgentNodeImpl);
