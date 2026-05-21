"use client";

import { useCallback } from "react";
import {
	ReactFlow,
	Background,
	Controls,
	addEdge,
	applyEdgeChanges,
	applyNodeChanges,
	type Connection,
	type EdgeChange,
	type Node,
	type NodeChange,
	BackgroundVariant,
} from "@xyflow/react";

import { useCanvas } from "../store";
import { nodeTypes, type AppNode } from "../registry";
import { FlowEdge } from "./FlowEdge";

const edgeTypes = { flow: FlowEdge };

export function Canvas() {
	const { nodes, edges, setNodes, setEdges, select } = useCanvas();

	const onNodesChange = useCallback(
		(changes: NodeChange<AppNode>[]) =>
			setNodes(applyNodeChanges(changes, useCanvas.getState().nodes) as AppNode[]),
		[setNodes],
	);

	const onEdgesChange = useCallback(
		(changes: EdgeChange[]) => setEdges(applyEdgeChanges(changes, useCanvas.getState().edges)),
		[setEdges],
	);

	const onConnect = useCallback(
		(params: Connection) => setEdges(addEdge(params, edges)),
		[edges, setEdges],
	);

	const onNodeClick = useCallback(
		(_event: React.MouseEvent, node: Node) => select(node.id),
		[select],
	);

	const onPaneClick = useCallback(() => select(null), [select]);

	return (
		<div className="h-full w-full">
			<ReactFlow
				nodes={nodes}
				edges={edges}
				onNodesChange={onNodesChange}
				onEdgesChange={onEdgesChange}
				onConnect={onConnect}
				onNodeClick={onNodeClick}
				onPaneClick={onPaneClick}
				defaultEdgeOptions={{ type: "flow" }}
				edgeTypes={edgeTypes}
				nodeTypes={nodeTypes}
				fitView
			>
				<Background color="gray" gap={25} variant={BackgroundVariant.Dots} />
				<Controls position="bottom-right" showInteractive={true} />
			</ReactFlow>
		</div>
	);
}
