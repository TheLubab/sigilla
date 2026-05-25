"use client";

import { useCallback, useEffect, useRef } from "react";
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

import { nodeTypes, type AppNode } from "../registry";
import { FlowEdge } from "./FlowEdge";
import { useCanvas } from "../useCanvas";
import { usePersistCanvas } from "../use-persist-canvas";
import { createAgency } from "../actions";
import { useRouter } from "next/navigation";

const edgeTypes = { flow: FlowEdge };


export function Canvas(
	{
		canvasId,
		isNew,
	}: {
		canvasId: string | null;
		isNew: boolean;
	}
) {
	const nodes = useCanvas((s) => s.nodes);
	const edges = useCanvas((s) => s.edges);
	const setNodes = useCanvas((s) => s.setNodes);
	const setEdges = useCanvas((s) => s.setEdges);
	const select = useCanvas((s) => s.select);

	const prevCounts = useRef({ nodes: nodes.length, edges: edges.length });
	const creatingRef = useRef(false);
	const router = useRouter();


	// TODO: replace with websocket or save only idle or something better than this, currently it saves every 3s if changes
	usePersistCanvas({ canvasId, nodes, edges });


	// Create new on-db agency if nodes or edges changes
	useEffect(() => {
		const changed =
			nodes.length !== prevCounts.current.nodes ||
			edges.length !== prevCounts.current.edges;
		prevCounts.current = { nodes: nodes.length, edges: edges.length };

		if (!changed) return;

		if (isNew && !canvasId && !creatingRef.current) {
			creatingRef.current = true;
			alert("CREATE NEW")
			const name = nodes.find(({ type }) => type === "agency")?.data.label;
			createAgency({ nodes, edges, name }).then((newId) => {
				router.replace(`/app/agency/${newId}`);
			});
		}
	}, [nodes.length, edges.length, isNew, canvasId, router]);


	const onNodesChange = useCallback(
		(changes: NodeChange<AppNode>[]) =>
			setNodes(applyNodeChanges(changes, nodes) as AppNode[]),
		[nodes, setNodes],
	);

	const onEdgesChange = useCallback(
		(changes: EdgeChange[]) => setEdges(applyEdgeChanges(changes, edges)),
		[edges, setEdges],
	);

	const onConnect = useCallback(
		(params: Connection) => setEdges(addEdge(params, edges)),
		[edges, setEdges],
	);

	const onNodeClick = useCallback(
		(_e: React.MouseEvent, node: Node) => select(node.id),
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
