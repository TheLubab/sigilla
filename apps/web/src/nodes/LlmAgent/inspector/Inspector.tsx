"use client";

import type { Node } from "@xyflow/react";
import { useCanvas } from "@/canvas/useCanvas";
import {
	CopyFieldRow,
	InspectorSection,
} from "@/canvas/ui/inspector/primitives";

import { LLM_MODELS, type LlmAgentNodeData, type LlmModel } from "..";

const DESCRIPTION =
	"An autonomous AI agent that acts under the permit's rules. Pick a model and prime it with a system prompt.";

export function Inspector({ node }: { node: Node<LlmAgentNodeData, "llm-agent"> }) {
	const patch = useCanvas((s) => s.patchNodeData);
	const { model, systemPrompt, hotWalletAddress } = node.data;

	return (
		<div className="flex flex-col gap-4">
			<p className="text-xs text-muted">{DESCRIPTION}</p>

			<InspectorSection
				label="Model"
				info="The LLM that drives the agent. Switching models requires re-publishing."
			>
				<select
					value={model}
					onChange={(e) => patch(node.id, { model: e.target.value as LlmModel })}
					className="w-full rounded border border-line bg-bg px-2 py-1 text-xs text-ink outline-none focus:border-accent"
				>
					{LLM_MODELS.map((m) => (
						<option key={m.key} value={m.key}>
							{m.label}
						</option>
					))}
				</select>
			</InspectorSection>

			<InspectorSection
				label="System prompt"
				info="The initial instructions handed to the agent every run. Keep it tight — your permit constrains what the agent can actually do."
			>
				<textarea
					value={systemPrompt}
					onChange={(e) => patch(node.id, { systemPrompt: e.target.value })}
					rows={6}
					placeholder="You are a market-making agent…"
					className="w-full resize-y rounded border border-line bg-bg px-2 py-1.5 font-mono text-[11px] leading-snug text-ink outline-none focus:border-accent"
				/>
			</InspectorSection>

			<InspectorSection
				label="Hot wallet"
				info="The wallet that holds the PermitCap and signs the agent's transactions. Generated on publish."
			>
				{hotWalletAddress ? (
					<CopyFieldRow label="Address" value={hotWalletAddress} />
				) : (
					<p className="text-xs italic text-muted/70">Generated on publish.</p>
				)}
			</InspectorSection>
		</div>
	);
}
