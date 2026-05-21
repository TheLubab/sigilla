// types.ts
import type { ComponentType } from "react";
import type { NodeProps, Node } from "@xyflow/react";
import type { Transaction } from "@mysten/sui/transactions";
import type { SuiTransactionBlockResponse } from "@mysten/sui/client";

export type NodeKind =
	| "agency"
	| "permit"
	| "llm-agent"
	| "mcp-server"
	| "strategy-agent"
	| "cron"
	| "oracle"
	| "webhook"
	| "manual";

export interface BaseNodeData extends Record<string, unknown> {
	kind: NodeKind;
	label: string;
	errorMessage?: string;
}

export interface NodeModule<Data extends BaseNodeData = BaseNodeData> {
	kind: Data["kind"];
	label: string;
	blurb: string;
	icon: any;
	defaultData: () => Data;

	Node: ComponentType<NodeProps<Node<Data, Data["kind"]>>>;
	Inspector?: ComponentType<{ node: Node<Data, Data["kind"]> }>;

	publish?: {
		plan?: (node: Node<Data, Data["kind"]>, ctx: unknown) => unknown;
		build?: (node: Node<Data, Data["kind"]>, tx: Transaction, ctx: unknown) => void;
		apply?: (node: Node<Data, Data["kind"]>, resp: SuiTransactionBlockResponse) => Partial<Data>;
	};
}
