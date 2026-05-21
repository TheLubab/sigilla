"use client";

import { memo } from "react";
import { Position, type Node, type NodeProps } from "@xyflow/react";
import { ServerStack01Icon } from "@hugeicons/core-free-icons";

import { NodeCard } from "@/canvas/ui/shared/NodeCard";
import { LabeledHandle } from "@/canvas/ui/shared/LabeledHandle";
import type { McpServerNodeData } from "..";

type NodeType = Node<McpServerNodeData, "mcp-server">;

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

function McpServerNodeImpl({ data, selected }: NodeProps<NodeType>) {
	return (
		<NodeCard
			kindLabel="MCP Server"
			icon={ServerStack01Icon}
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
			<span className="font-mono">{endpointShort(data.endpoint)}</span>
		</NodeCard>
	);
}

export default memo(McpServerNodeImpl);
