"use client";

import { Handle, Position, type HandleType } from "@xyflow/react";
import { cn } from "@/lib/utils";

interface Props {
	type: HandleType;
	position: Position;
	id?: string;
	/** Caption rendered next to the handle. */
	label: string;
	/** Visual tone of the handle dot. */
	tone?: "accent" | "muted";
}

/**
 * A small wrapper around React Flow's `Handle` that pairs it with a caption
 * (e.g. "permits", "trigger"). Captions appear outside the node body so the
 * graph reads like a wiring diagram, not a settings form.
 */
export function LabeledHandle({
	type,
	position,
	id,
	label,
	tone = "accent",
}: Props) {
	const dot =
		tone === "accent"
			? "bg-accent"
			: "bg-node-muted";
	const isHorizontal = position === Position.Left || position === Position.Right;

	return (
		<>
			<Handle
				type={type}
				position={position}
				id={id}
				className="bg-none border-none h-3 w-3 hover:scale-125 z-50 transition-transform"
			>
				<span
					className={cn(
						"-translate-y-1/2 pointer-events-none absolute left-1/2 top-1/2  -translate-x-1/2",
						"rounded-full h-2.5 w-2.5 border-2 border-canvas transition-transform",
						dot,
					)} />
				<span
					className={cn(
						"absolute left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2",
						"rounded-full h-9 w-9",
					)} />
			</Handle>
			<span
				className={cn(
					"pointer-events-none absolute select-none",
					"font-mono text-[9px] uppercase tracking-wider text-node-muted",
					isHorizontal
						? position === Position.Right
							? "right-0 translate-x-[calc(100%+8px)] top-1/2 -translate-y-1/2"
							: "left-0 -translate-x-[calc(100%+8px)] top-1/2 -translate-y-1/2"
						: position === Position.Bottom
							? "left-1/2 -translate-x-1/2 -bottom-4"
							: "left-1/2 -translate-x-1/2 -top-4",
				)}
			>
				{label}
			</span>
		</>
	);
}
