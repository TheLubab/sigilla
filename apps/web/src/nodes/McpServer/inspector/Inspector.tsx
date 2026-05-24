"use client";

import type { Node } from "@xyflow/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";

import { useCanvas } from "@/canvas/useCanvas";
import {
	CopyFieldRow,
	InspectorSection,
} from "@/canvas/ui/inspector/primitives";

import type { McpServerNodeData } from "..";

const DESCRIPTION =
	"Exposes the permit's allowed actions as MCP tools. Any MCP-compatible client (Claude Desktop, Cursor, custom apps) can plug in and act under the rules.";

export function Inspector({
	node,
}: {
	node: Node<McpServerNodeData, "mcp-server">;
}) {
	const patch = useCanvas((s) => s.patchNodeData);
	const { endpoint, authToken, allowedClients } = node.data;

	const addClient = () => {
		patch(node.id, { allowedClients: [...allowedClients, ""] });
	};

	const updateClient = (i: number, value: string) => {
		patch(node.id, {
			allowedClients: allowedClients.map((c, idx) => (idx === i ? value : c)),
		});
	};

	const removeClient = (i: number) => {
		patch(node.id, {
			allowedClients: allowedClients.filter((_, idx) => idx !== i),
		});
	};

	return (
		<div className="flex flex-col gap-4">
			<p className="text-xs text-muted">{DESCRIPTION}</p>

			<InspectorSection
				label="Endpoint"
				info="The MCP server URL. Use this in your MCP client's config. Generated when you publish."
			>
				{endpoint ? (
					<CopyFieldRow label="URL" value={endpoint} />
				) : (
					<p className="text-xs italic text-muted/70">Generated on publish.</p>
				)}
			</InspectorSection>

			<InspectorSection
				label="Auth token"
				info="Bearer token required by clients calling the endpoint. Rotate any time — old token stops working immediately."
			>
				{authToken ? (
					<div className="flex flex-col gap-1.5">
						<CopyFieldRow label="Token" value={authToken} />
						<button
							type="button"
							className="self-start text-[10px] text-muted transition-colors hover:text-accent"
						>
							+ rotate token
						</button>
					</div>
				) : (
					<p className="text-xs italic text-muted/70">Generated on publish.</p>
				)}
			</InspectorSection>

			<InspectorSection
				label="Allowed clients"
				info="Optional allow-list of client IDs. Leave empty to accept any client with a valid token."
				onAdd={addClient}
			>
				{allowedClients.length === 0 ? (
					<p className="text-xs italic text-muted/70">
						Any client with the auth token.
					</p>
				) : (
					<div className="flex flex-col gap-1.5">
						{allowedClients.map((c, i) => (
							<div key={i} className="flex items-center gap-1.5">
								<input
									type="text"
									value={c}
									onChange={(e) => updateClient(i, e.target.value)}
									placeholder="client-id"
									className="flex-1 rounded border border-line bg-transparent px-1.5 py-0.5 font-mono text-xs text-ink outline-none focus:border-accent placeholder:text-muted/50"
								/>
								<button
									type="button"
									onClick={() => removeClient(i)}
									className="shrink-0 rounded p-0.5 text-muted transition-colors hover:text-danger"
								>
									<HugeiconsIcon
										icon={Cancel01Icon}
										className="h-3 w-3"
										strokeWidth={2.5}
									/>
								</button>
							</div>
						))}
					</div>
				)}
			</InspectorSection>
		</div>
	);
}
