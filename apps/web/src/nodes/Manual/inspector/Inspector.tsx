"use client";

import type { Node } from "@xyflow/react";
import { useCanvas } from "@/canvas/useCanvas";
import { InspectorSection } from "@/canvas/ui/inspector/primitives";
import type { ManualNodeData } from "..";

const DESCRIPTION =
	"Fires the principal once when you click Run. Useful for testing or rare one-shots.";

export function Inspector({
	node,
}: {
	node: Node<ManualNodeData, "manual">;
}) {
	const patch = useCanvas((s) => s.patchNodeData);
	const { lastFiredAt } = node.data;

	return (
		<div className="flex flex-col gap-4">
			<p className="text-xs text-muted">{DESCRIPTION}</p>

			<InspectorSection label="Fire">
				<button
					type="button"
					onClick={() => patch(node.id, { lastFiredAt: Date.now() })}
					className="w-full rounded-md border border-accent/40 bg-accent/10 px-3 py-2 text-xs font-semibold text-accent transition-colors hover:bg-accent/20"
				>
					Run now
				</button>
			</InspectorSection>

			<InspectorSection label="History">
				{lastFiredAt ? (
					<p className="text-xs text-muted">
						Last fired: {new Date(lastFiredAt).toLocaleString()}
					</p>
				) : (
					<p className="text-xs italic text-muted/70">No runs yet.</p>
				)}
			</InspectorSection>
		</div>
	);
}
