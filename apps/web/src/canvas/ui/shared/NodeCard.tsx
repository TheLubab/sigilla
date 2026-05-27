"use client";

import type { ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "@/lib/utils";
import { StatusDot } from "@/ui/status";

type Variant = "principal" | "trigger";

type StatusVariant = "success" | "warning" | "danger" | "info" | "neutral";
type StatusState = "static" | "pulse" | "loading" | "offline";

interface Props {
	/** Visual variant. Principals are tall white cards with an external chip;
	 *  triggers are slimmer warm-tinted pills with the icon inline. */
	variant?: Variant;
	/** Text shown in the external chip (principals) or as the kind tooltip. */
	kindLabel: string;
	icon: any;
	label: string;
	selected?: boolean;
	statusVariant?: StatusVariant;
	statusState?: StatusState;
	/** Summary line below the header. */
	children?: ReactNode;
	/** Handles slot. */
	handles?: ReactNode;
}

export function NodeCard({
	variant = "principal",
	kindLabel,
	icon,
	label,
	selected,
	statusVariant = "neutral",
	statusState = "offline",
	children,
	handles,
}: Props) {
	if (variant === "trigger") {
		return (
			<div
				className={cn(
					"relative w-44 rounded-3xl bg-amber-50/70 px-3 py-2.5 ring-1 ring-amber-200/60 transition-all duration-150",
					"shadow-[0_6px_18px_-10px_rgba(180,120,30,0.25),_0_1px_3px_-1px_rgba(0,0,0,0.06)]",
					selected && "ring-2 ring-accent ring-offset-2",
				)}
				title={kindLabel}
			>
				{/* Inline header: icon + label + status */}
				<div className="flex items-center gap-1.5">
					<HugeiconsIcon
						icon={icon}
						className="h-3.5 w-3.5 shrink-0 text-amber-700"
						strokeWidth={1.8}
					/>
					<span className="min-w-0 flex-1 truncate text-xs font-medium text-ink">
						{label}
					</span>
					<StatusDot variant={statusVariant} state={statusState} />
				</div>

				{children && (
					<div className="mt-1 text-[10.5px] leading-snug text-amber-900/65">
						{children}
					</div>
				)}

				{handles}
			</div>
		);
	}

	// Principal (default)
	return (
		<div
			className={cn(
				"relative w-52 rounded-2xl bg-base-50 p-3 transition-all duration-150",
				"shadow-[0_8px_24px_-12px_rgba(0,0,0,0.18),_0_2px_6px_-2px_rgba(0,0,0,0.08)]",
				selected && "ring-2 ring-accent ring-offset-2",
			)}
		>
			{/* External kind chip (above the card, top-left) */}
			<div className="absolute -top-6 left-0 flex h-6 items-center gap-1 px-2">
				<HugeiconsIcon
					icon={icon}
					className="h-4 w-4 text-ink-soft"
					strokeWidth={1.8}
				/>
				<h3 className="truncate text-xs font-medium text-ink-soft">{kindLabel}</h3>
			</div>

			{/* Inner header: label + status */}
			<div className="flex items-center justify-between gap-2">
				<span className="min-w-0 flex-1 truncate text-xs font-medium text-ink">
					{label}
				</span>
				<StatusDot variant={statusVariant} state={statusState} />
			</div>

			{children && (
				<div className="mt-2 text-[11px] leading-snug text-muted">{children}</div>
			)}

			{handles}
		</div>
	);
}
