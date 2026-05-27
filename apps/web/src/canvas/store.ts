"use client";

import { createStore } from "zustand";
import type { Edge } from "@xyflow/react";
import { type NodeKind } from "./types";
import { nodeRegistry, type AppNode } from "./registry";

export interface CanvasState {
	nodes: AppNode[];
	edges: Edge[];
	selectedId: string | null;
	addNode: (kind: NodeKind) => void;
	setNodes: (next: AppNode[]) => void;
	setEdges: (next: Edge[]) => void;
	select: (id: string | null) => void;
	patchNodeData: <T extends AppNode["type"]>(
		id: string,
		patch: Partial<Extract<AppNode, { type: T }>["data"]>
	) => void;
}

export type CanvasInit = {
	nodes: AppNode[];
	edges: Edge[];
}
export function createCanvasStore(init: CanvasInit) {
	let nextId = 1;
	return createStore<CanvasState>((set) => ({
		nodes: init.nodes,
		edges: init.edges,
		selectedId: null,
		addNode: (kind) => {
			const module = nodeRegistry[kind];
			if (!module || kind === "agency") return;
			set((state) => {
				const nextY = state.nodes.length
					? Math.max(...state.nodes.map((n) => n.position.y)) + 150
					: 0;
				const newNode: AppNode = {
					id: `${kind}-${nextId++}`,
					type: kind,
					position: { x: 0, y: nextY },
					data: module.defaultData(),
				};
				return { nodes: [...state.nodes, newNode] };
			});
		},
		setNodes: (nodes) => set({ nodes }),
		setEdges: (edges) => set({ edges }),
		select: (id) => set({ selectedId: id }),
		patchNodeData: (id, patch) =>
			set((state) => ({
				nodes: state.nodes.map((n) =>
					n.id === id ? ({ ...n, data: { ...n.data, ...patch } } as AppNode) : n,
				),
			})),
	}));
}
