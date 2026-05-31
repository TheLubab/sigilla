"use client";

import { Handle, Position, type HandleType } from "@xyflow/react";
import { cn } from "@/lib/utils";

interface Props {
	type: HandleType;
	position: Position;
	id?: string;
	label: string;
	tone?: "accent" | "muted";
}

const WRAPPER: Record<Position, string> = {
	[Position.Top]: "flex-col-reverse left-1/2 translate-y-full -translate-x-1/2",
	[Position.Bottom]: "flex-col left-1/2 -translate-y-[6px] -translate-x-1/2",
	[Position.Left]: "flex-row-reverse top-1/2 -translate-x-full -translate-y-1/2",
	[Position.Right]: "top-1/2 -translate-y-1/2 translate-x-[6px]",
};

export function LabeledHandle({ type, position, id, label, tone = "accent" }: Props) {
	const isHorizontal = position === Position.Left || position === Position.Right;

	return (
		<>
			<Handle type={type} position={position} id={id} className="z-30">
				<div className={cn("absolute flex items-center", WRAPPER[position])}>
					<div className="group/dot relative flex h-3.5 w-3.5 items-center justify-center">
						{/* bloom */}
						<span
							className={cn(
								"absolute -inset-1 rounded-full opacity-0 blur-md transition-opacity duration-300 group-hover/dot:opacity-40",
								tone === "accent" ? "bg-primary-500" : "bg-base-400",
							)}
						/>
						{/* ring */}
						<span
							className={cn(
								"absolute inset-0 rounded-full border-[1.5px] bg-canvas transition-colors duration-200",
								tone === "accent"
									? "border-primary-600/80 group-hover/dot:border-primary-500"
									: "border-base-500/70 group-hover/dot:border-base-400",
							)}
						/>
						{/* inner dot */}
						<span
							className={cn(
								"h-1.5 w-1.5 rounded-full transition-all duration-200 group-hover/dot:scale-[1.6]",
								tone === "accent" ? "bg-primary-600" : "bg-base-500",
							)}
						/>
					</div>
				</div>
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
