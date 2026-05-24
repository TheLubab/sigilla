"use client";

import { create, createStore } from "zustand";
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

const initialNodes: AppNode[] = [
	{
		id: "agency-1",
		type: "agency",
		position: { x: 260, y: 0 },
		data: {
			...nodeRegistry["agency"].defaultData(),
			label: "My Agency",
			state: "deployed",
			agency: {
				agencyId: "0x7a8e2b9c3f4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f",
				ownerCapId: "0x7a8e2b9c3f4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f",
				balances: [
					{ symbol: "SUI", amount: "2,450.00" },
					{ symbol: "USDC", amount: "500.00" },
				],
			},
		},
	},
	{
		id: "permit-draft",
		type: "permit",
		position: { x: 60, y: 240 },
		data: { ...nodeRegistry["permit"].defaultData(), label: "Market Maker" },
	},
	{
		id: "permit-deployed",
		type: "permit",
		position: { x: 460, y: 240 },
		data: {
			...nodeRegistry["permit"].defaultData(),
			label: "Arb Bot",
			state: "deployed",
			permit: {
				permitId: "0x1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b",
				permitCapId: "0x9f8e7d6c5b4a3928170615040302010f0e0d0c0b0a09080706050403020100ff",
			},
			policies: [
				{
					id: "p1",
					kind: "spending",
					config: {
						coinPolicies: [
							{ coinKey: "SUI" as const, perTxMax: 100, windows: [{ max: 1000, resetMs: 86_400_000 }] },
						],
					},
				},
				{
					id: "p2",
					kind: "quickswap",
					config: {
						poolPolicies: [{ poolKey: "SUI_DBUSDC" as const, maxInPerTx: 500 }],
						coinBudgets: [],
						maxDeepFeePerTx: 1,
					},
				},
			],
		},
	},
];

initialNodes.push(
	{
		id: "llm-agent-1",
		type: "llm-agent",
		position: { x: 460, y: 520 },
		data: { ...nodeRegistry["llm-agent"].defaultData(), label: "Arb LLM" },
	},
	{
		id: "cron-1",
		type: "cron",
		position: { x: 180, y: 540 },
		data: { ...nodeRegistry["cron"].defaultData(), label: "Hourly tick" },
	},
);

const initialEdges: Edge[] = [
	{ id: "agency-1__permit-draft", source: "agency-1", target: "permit-draft" },
	{ id: "agency-1__permit-deployed", source: "agency-1", target: "permit-deployed" },
	{
		id: "permit-deployed__llm-agent-1",
		source: "permit-deployed",
		target: "llm-agent-1",
		targetHandle: "cap",
	},
	{
		id: "cron-1__llm-agent-1",
		source: "cron-1",
		target: "llm-agent-1",
		targetHandle: "trigger",
	},
];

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
