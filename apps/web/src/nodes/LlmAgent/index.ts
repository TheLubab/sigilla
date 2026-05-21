import { AiBrain01Icon } from "@hugeicons/core-free-icons";
import type { NodeModule, BaseNodeData } from "@/canvas/types";
import Node from "./ui/Node";
import { Inspector } from "./inspector/Inspector";

export type LlmModel =
	| "claude-sonnet-4"
	| "claude-opus-4"
	| "gpt-5"
	| "gpt-5-mini"
	| "gemini-2.5-pro";

export const LLM_MODELS: { key: LlmModel; label: string }[] = [
	{ key: "claude-sonnet-4", label: "Claude Sonnet 4" },
	{ key: "claude-opus-4", label: "Claude Opus 4" },
	{ key: "gpt-5", label: "GPT-5" },
	{ key: "gpt-5-mini", label: "GPT-5 mini" },
	{ key: "gemini-2.5-pro", label: "Gemini 2.5 Pro" },
];

export interface LlmAgentNodeData extends BaseNodeData {
	kind: "llm-agent";
	state: "draft" | "deployed";
	model: LlmModel;
	systemPrompt: string;
	hotWalletAddress?: string;
}

const llmAgentModule: NodeModule<LlmAgentNodeData> = {
	kind: "llm-agent",
	label: "LLM Agent",
	blurb: "Autonomous AI agent that acts under the permit.",
	icon: AiBrain01Icon,
	defaultData: () => ({
		kind: "llm-agent",
		label: "LLM Agent",
		state: "draft",
		model: "claude-sonnet-4",
		systemPrompt: "You are a trading agent. Act under the permit's rules.",
	}),
	Node,
	Inspector,
};

export default llmAgentModule;
