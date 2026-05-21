import type { Node } from "@xyflow/react";
import { type NodeModule, type NodeKind } from "./types";

import agencyModule, { type AgencyNodeData } from "@/nodes/Agency";
import permitModule, { type PermitNodeData } from "@/nodes/Permit";
import llmAgentModule, { type LlmAgentNodeData } from "@/nodes/LlmAgent";
import mcpServerModule, { type McpServerNodeData } from "@/nodes/McpServer";
import strategyAgentModule, { type StrategyAgentNodeData } from "@/nodes/StrategyAgent";
import cronModule, { type CronNodeData } from "@/nodes/Cron";
import oracleModule, { type OracleNodeData } from "@/nodes/Oracle";
import webhookModule, { type WebhookNodeData } from "@/nodes/Webhook";
import manualModule, { type ManualNodeData } from "@/nodes/Manual";

export type AppNodeData =
	| AgencyNodeData
	| PermitNodeData
	| LlmAgentNodeData
	| McpServerNodeData
	| StrategyAgentNodeData
	| CronNodeData
	| OracleNodeData
	| WebhookNodeData
	| ManualNodeData;

export type AppNode =
	| Node<AgencyNodeData, "agency">
	| Node<PermitNodeData, "permit">
	| Node<LlmAgentNodeData, "llm-agent">
	| Node<McpServerNodeData, "mcp-server">
	| Node<StrategyAgentNodeData, "strategy-agent">
	| Node<CronNodeData, "cron">
	| Node<OracleNodeData, "oracle">
	| Node<WebhookNodeData, "webhook">
	| Node<ManualNodeData, "manual">;

export const nodeRegistry: Record<NodeKind, NodeModule<any>> = {
	agency: agencyModule,
	permit: permitModule,
	"llm-agent": llmAgentModule,
	"mcp-server": mcpServerModule,
	"strategy-agent": strategyAgentModule,
	cron: cronModule,
	oracle: oracleModule,
	webhook: webhookModule,
	manual: manualModule,
};

// Helper export for <ReactFlow nodeTypes={nodeTypes} />
export const nodeTypes = Object.fromEntries(
	Object.entries(nodeRegistry).map(([kind, mod]) => [kind, mod.Node])
);
