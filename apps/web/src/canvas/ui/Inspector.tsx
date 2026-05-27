"use client";

import { nodeRegistry } from "@/canvas/registry";
import type { NodeKind } from "@/canvas/types";
import { cn } from "@/lib/utils";
import { useCanvas } from "../useCanvas";

const STATUS_COLORS: Record<string, string> = {
	deployed: "bg-ok",
	deploying: "bg-accent animate-pulse",
	error: "bg-danger",
	revoked: "bg-danger/50",
};

function StatusIndicator({ status }: { status: string }) {
	return (
		<div className="flex items-center gap-1">
			<span
				className={cn(
					"h-1.5 w-1.5 shrink-0 rounded-full",
					STATUS_COLORS[status] ?? "bg-line",
				)}
			/>
			<span className="text-[9px] font-semibold uppercase tracking-widest text-muted">
				{status}
			</span>
		</div>
	);
}

export function Inspector() {
	const selectedId = useCanvas((s) => s.selectedId);
	const node = useCanvas((s) =>
		selectedId ? (s.nodes.find((n) => n.id === selectedId) ?? null) : null,
	);
	const patch = useCanvas((s) => s.patchNodeData);

	if (!node) {
		return (
			<aside className="flex w-80 flex-col border-l border-line bg-base-50 p-3">
				<p className="text-xs text-muted">Select a node.</p>
			</aside>
		);
	}

	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const d = node.data as any;
	const kind: string = d.kind;
	const status: string = d.state ?? d.status ?? "draft";

	const module = nodeRegistry[kind as NodeKind];
	const InspectorBody = module?.Inspector;
	const kindLabel = module?.label ?? kind;

	return (
		<aside className="flex w-80 flex-col gap-4 overflow-auto border-l border-line bg-base-50 p-3">
			{/* Identity block */}
			<div className="flex flex-col gap-1.5">
				<div className="flex items-center justify-between">
					<span className="rounded bg-line px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-widest text-muted">
						{kindLabel}
					</span>
					<StatusIndicator status={status} />
				</div>
				<input
					className="w-full border-b border-transparent bg-transparent pb-0.5 text-sm font-semibold text-ink outline-none placeholder:text-muted/40 transition-colors hover:border-line focus:border-accent"
					value={node.data.label}
					onChange={(e) => patch(node.id, { label: e.target.value })}
					placeholder="Untitled"
				/>
			</div>

			{InspectorBody ? (
				/* eslint-disable-next-line @typescript-eslint/no-explicit-any */
				<InspectorBody node={node as any} />
			) : (
				<p className="text-xs text-muted">No inspector for this kind.</p>
			)}
		</aside>
	);
}
