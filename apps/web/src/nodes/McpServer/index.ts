import { ServerStack01Icon } from "@hugeicons/core-free-icons";
import type { NodeModule, BaseNodeData } from "@/canvas/types";
import Node from "./ui/Node";
import { Inspector } from "./inspector/Inspector";

export interface McpServerNodeData extends BaseNodeData {
	kind: "mcp-server";
	state: "draft" | "deployed";
	endpoint?: string;
	authToken?: string;
	allowedClients: string[];
}

const mcpServerModule: NodeModule<McpServerNodeData> = {
	kind: "mcp-server",
	label: "MCP Server",
	blurb: "Expose the permit as MCP tools so any compatible AI can use it.",
	icon: ServerStack01Icon,
	defaultData: () => ({
		kind: "mcp-server",
		label: "MCP Server",
		state: "draft",
		allowedClients: [],
	}),
	Node,
	Inspector,
};

export default mcpServerModule;
