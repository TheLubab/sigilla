"use client";

import { memo, useCallback } from "react";
import { Node, Position, type NodeProps } from "@xyflow/react";

import { ActionHandle } from "@/canvas/ui/shared/ActionHandle";
import { useCanvas } from "@/canvas/useCanvas";
import { nodeRegistry } from "@/canvas/registry";
import type { AppNode } from "@/canvas/registry";
import bg from "@/assets/images/bg2.jpg";
import Image from "next/image";
import { HugeiconsIcon } from "@hugeicons/react";
import { MoneySafeIcon } from "@hugeicons/core-free-icons";
import { EmptyState } from "./EmptyState";
import { DeployedState } from "./DeployedState";
import { LoadingState } from "./LoadingState";
import { AgencyNodeData } from "..";
import { cn } from "@/lib/utils";

export type AgencyNodeType = Node<AgencyNodeData, "agency">;

function AgencyNode(props: NodeProps<AgencyNodeType>) {
	const { id, data, selected } = props;
	const deployed = data.state === "deployed" && !!data.agency;
	const deploying = data.state === "deploying";

	const nodes = useCanvas((s) => s.nodes);
	const edges = useCanvas((s) => s.edges);
	const setNodes = useCanvas((s) => s.setNodes);
	const setEdges = useCanvas((s) => s.setEdges);

	const handleAddPermit = useCallback(() => {
		const self = nodes.find((n) => n.id === id);
		if (!self) return;
		const newId = `permit-${Date.now()}`;
		setNodes([...nodes, {
			id: newId,
			type: "permit",
			position: { x: self.position.x, y: self.position.y + 300 },
			data: nodeRegistry["permit"].defaultData(),
		} as AppNode]);
		setEdges([...edges, { id: `${id}__${newId}`, source: id, target: newId }]);
	}, [id, nodes, edges, setNodes, setEdges]);

	return (
		<div className={cn(
			"relative w-60 text-xs rounded-3xl bg-blue-300 transition-all duration-150",
			selected && "ring-2 ring-accent ring-offset-2",
		)}>
			<div className="absolute top-0 -left-2 -translate-y-full h-6 px-2 flex gap-1 justify-center items-center">
				<HugeiconsIcon icon={MoneySafeIcon} className="h-4 w-4" />
				<h3 className="truncate font-medium">
					{data.label || "Agency"} Wallet
				</h3>
			</div>

			{deploying ? (
				<LoadingState />
			) : deployed ? (
				<DeployedState {...props} />
			) : (
				<EmptyState {...props} />
			)}

			<div className="border-3 border-blue-100 z-20 backdrop-blur-xs bg-base-200/10 overflow-hidden object-cover rounded-3xl absolute inset-0" />
			<Image
				alt="background abstract"
				src={bg}
				placeholder="blur"
				quality={100}
				fill
				sizes="300px"
				className="z-10 object-cover rounded-3xl absolute inset-0"
			/>
			<ActionHandle
				type="source"
				position={Position.Bottom}
				label="permits"
				addLabel="permit"
				tone={deployed ? "accent" : "muted"}
				onAdd={handleAddPermit}
			/>
		</div>
	);
}

export default memo(AgencyNode);
