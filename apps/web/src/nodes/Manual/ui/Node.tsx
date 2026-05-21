"use client";

import { memo } from "react";
import { Position, type Node, type NodeProps } from "@xyflow/react";
import { CursorPointer01Icon } from "@hugeicons/core-free-icons";

import { NodeCard } from "@/canvas/ui/shared/NodeCard";
import { LabeledHandle } from "@/canvas/ui/shared/LabeledHandle";
import type { ManualNodeData } from "..";

type NodeType = Node<ManualNodeData, "manual">;

function relTime(ts?: number) {
	if (!ts) return "Never fired";
	const diff = Date.now() - ts;
	const m = Math.floor(diff / 60_000);
	if (m < 1) return "Fired just now";
	if (m < 60) return `Fired ${m}m ago`;
	const h = Math.floor(m / 60);
	if (h < 24) return `Fired ${h}h ago`;
	return `Fired ${Math.floor(h / 24)}d ago`;
}

function ManualNodeImpl({ data, selected }: NodeProps<NodeType>) {
	return (
		<NodeCard
			variant="trigger"
			kindLabel="Manual"
			icon={CursorPointer01Icon}
			label={data.label}
			selected={selected}
			statusVariant={data.state === "deployed" ? "warning" : "neutral"}
			statusState={data.state === "deployed" ? "static" : "offline"}
			handles={
				<LabeledHandle
					type="source"
					position={Position.Right}
					label="fire"
					tone={data.state === "deployed" ? "accent" : "muted"}
				/>
			}
		>
			{relTime(data.lastFiredAt)}
		</NodeCard>
	);
}

export default memo(ManualNodeImpl);
