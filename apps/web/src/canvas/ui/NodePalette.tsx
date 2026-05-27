"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { nodeRegistry } from "@/canvas/registry";
import type { NodeKind } from "@/canvas/types";
import { cn } from "@/lib/utils";
import { useCanvas } from "../useCanvas";

interface Group {
	label: string;
	kinds: NodeKind[];
	accent: string;
}

const GROUPS: Group[] = [
	{ label: "Primitives", accent: "text-cyan-700", kinds: ["permit"] },
	{ label: "Principals", accent: "text-lime-700", kinds: ["llm-agent", "mcp-server", "strategy-agent"] },
	{ label: "Triggers", accent: "text-amber-700", kinds: ["cron", "oracle", "webhook", "manual"] },
];

export function NodePalette() {
	const addNode = useCanvas((s) => s.addNode);

	return (
		<>
			{GROUPS.map((group) => (
				<div key={group.label} className="flex flex-col gap-1.5">
					<div className="ps-4 flex items-center gap-2">
						<span className={cn(group.accent, "shrink-0 text-xxs font-bold uppercase tracking-widest")}>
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
									"cursor-pointer flex items-start gap-2 rounded text-black bg-base-50 px-4 py-3 text-left transition",
									"hover:border-base-200 hover:bg-base-100",
								)}
							>
								<HugeiconsIcon
									icon={mod.icon}
									className={cn("mt-0.5 h-4 w-4 shrink-0", group.accent)}
									strokeWidth={1.8}
								/>
								<div className="min-w-0">
									<div className={cn("text-xs font-medium", group.accent)}>{mod.label}</div>
									<div className="mt-0.5 text-xs leading-snug">
										{mod.blurb}
									</div>
								</div>
							</button>
						);
					})}
				</div>
			))}
		</>
	);
}
