"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { useCanvas } from "@/canvas/store";
import { nodeRegistry } from "@/canvas/registry";
import type { NodeKind } from "@/canvas/types";
import { cn } from "@/lib/utils";

interface Group {
	label: string;
	kinds: NodeKind[];
}

const GROUPS: Group[] = [
	{ label: "Primitives", kinds: ["permit"] },
	{ label: "Principals", kinds: ["llm-agent", "mcp-server", "strategy-agent"] },
	{ label: "Triggers", kinds: ["cron", "oracle", "webhook", "manual"] },
];

export function NodePalette() {
	const addNode = useCanvas((s) => s.addNode);

	return (
		<aside className="flex w-64 flex-col gap-4 overflow-auto border-r border-line bg-panel p-3">
			<div className="text-[10px] font-bold uppercase tracking-widest text-muted">
				Nodes
			</div>

			{GROUPS.map((group) => (
				<div key={group.label} className="flex flex-col gap-1.5">
					<div className="flex items-center gap-2">
						<span className="shrink-0 text-[9px] font-bold uppercase tracking-widest text-muted/70">
							{group.label}
						</span>
						<div className="h-px flex-1 bg-line" />
					</div>
					{group.kinds.map((kind) => {
						const mod = nodeRegistry[kind];
						if (!mod) return null;
						return (
							<button
								key={kind}
								type="button"
								onClick={() => addNode(kind)}
								className={cn(
									"flex items-start gap-2 rounded border border-line bg-bg p-2.5 text-left transition",
									"hover:border-accent hover:bg-accent-bg",
								)}
							>
								<HugeiconsIcon
									icon={mod.icon}
									className="mt-0.5 h-4 w-4 shrink-0 text-ink-soft"
									strokeWidth={1.8}
								/>
								<div className="min-w-0">
									<div className="text-xs font-medium text-ink">{mod.label}</div>
									<div className="mt-0.5 text-[10.5px] leading-snug text-muted">
										{mod.blurb}
									</div>
								</div>
							</button>
						);
					})}
				</div>
			))}
		</aside>
	);
}
