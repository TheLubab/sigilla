"use client";

import { useState, useCallback } from "react";
import { Handle, Position, type HandleType } from "@xyflow/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { PlusSignIcon } from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";

const COOLDOWN_MS = 1500;

interface Props {
	type: HandleType;
	position: Position;
	id?: string;
	label: string;
	tone?: "accent" | "muted";
	addLabel?: string;
	/** Which side to place the add button relative to the handle. Default "right". */
	addSide?: "left" | "right";
	onAdd?: () => void;
}

export function ActionHandle({
	type, position, id, label, tone = "accent",
	addLabel, addSide = "right", onAdd,
}: Props) {
	const [cooling, setCooling] = useState(false);
	const dot = tone === "accent" ? "bg-accent" : "bg-node-muted";
	// Add button sits beside the handle, offset to the chosen side
	const addPos = position === Position.Bottom
		? addSide === "right"
			? "left-[calc(50%+20px)] -bottom-14"
			: "right-[calc(50%+20px)] -bottom-14"
		: position === Position.Top
			? addSide === "right"
				? "left-[calc(50%+20px)] -top-14"
				: "right-[calc(50%+20px)] -top-14"
			: position === Position.Left
				? "-left-14 top-[calc(50%+20px)]"
				: position === Position.Right
					? "right-[-56px] top-[calc(50%+20px)]"
					: "left-1/2 -translate-x-1/2 -bottom-14";

	const handleClick = useCallback((e: React.MouseEvent) => {
		e.stopPropagation();
		if (cooling || !onAdd) return;
		onAdd();
		setCooling(true);
		setTimeout(() => setCooling(false), COOLDOWN_MS);
	}, [cooling, onAdd]);

	return (
		<>
			<Handle
				type={type}
				position={position}
				id={id}
				className="bg-none border-none h-3 w-3 hover:scale-125 z-50 transition-transform"
			>
				<span className={cn(
					"-translate-y-1/2 pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2",
					"rounded-full h-2.5 w-2.5 border-2 border-canvas transition-transform",
					dot,
				)} />
				<span className="absolute left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full h-9 w-9" />
			</Handle>

			{/* Add button — offset to the side to avoid overlapping edges */}
			{onAdd && (
				<span className={cn("absolute flex flex-col items-center gap-0.5", addPos)}>
					<button
						type="button"
						disabled={cooling}
						onClick={handleClick}
						title={cooling ? "Please wait…" : `Add ${addLabel ?? label}`}
						className={cn(
							"group flex items-center justify-center w-7 h-7 rounded-full transition-all duration-200",
							cooling
								? "bg-accent/20 cursor-not-allowed"
								: "bg-accent/30 hover:bg-accent cursor-pointer hover:scale-110 active:scale-95",
						)}
					>
						<HugeiconsIcon
							icon={PlusSignIcon}
							className={cn("h-3.5 w-3.5 transition-colors", cooling ? "text-accent/50" : "text-accent group-hover:text-base-50")}
							strokeWidth={2.5}
						/>
					</button>
					<span className="font-mono text-[9px] uppercase tracking-wider text-node-muted whitespace-nowrap">
						{addLabel ?? label}
					</span>
				</span>
			)}
		</>
	);
}
