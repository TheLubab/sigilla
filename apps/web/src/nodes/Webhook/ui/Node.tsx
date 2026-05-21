"use client";

import { memo } from "react";
import { Position, type Node, type NodeProps } from "@xyflow/react";
import { Link04Icon } from "@hugeicons/core-free-icons";

import { NodeCard } from "@/canvas/ui/shared/NodeCard";
import { LabeledHandle } from "@/canvas/ui/shared/LabeledHandle";
import type { WebhookNodeData } from "..";

type NodeType = Node<WebhookNodeData, "webhook">;

function endpointShort(endpoint?: string) {
	if (!endpoint) return "Endpoint pending";
	try {
		const u = new URL(endpoint);
		const last = u.pathname.split("/").filter(Boolean).pop() ?? "";
		return `${u.host}${last ? `/…/${last.slice(-4)}` : ""}`;
	} catch {
		return endpoint;
	}
}

function WebhookNodeImpl({ data, selected }: NodeProps<NodeType>) {
	return (
		<NodeCard
			variant="trigger"
			kindLabel="Webhook"
			icon={Link04Icon}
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
			<span className="font-mono">{endpointShort(data.endpoint)}</span>
		</NodeCard>
	);
}

export default memo(WebhookNodeImpl);
