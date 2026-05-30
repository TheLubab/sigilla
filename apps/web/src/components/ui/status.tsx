import type { ComponentProps } from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const statusVariants = cva("", {
	variants: {
		variant: {
			success: "",
			warning: "",
			danger: "",
			info: "",
			neutral: "",
		},
	},
	defaultVariants: {
		variant: "neutral",
	},
})

const dotColor: Record<NonNullable<StatusVariant>, string> = {
	success: "bg-primary-500",
	warning: "bg-amber-500",
	danger: "bg-red-500",
	info: "bg-blue-500",
	neutral: "bg-base-400",
}

const ringColor: Record<NonNullable<StatusVariant>, string> = {
	success: "border-primary-500",
	warning: "border-amber-500",
	danger: "border-red-500",
	info: "border-blue-500",
	neutral: "border-base-400",
}

const badgeVariants = cva(
	"inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
	{
		variants: {
			variant: {
				success: "bg-primary-500/10 text-primary-700",
				warning: "bg-amber-500/10 text-amber-700",
				danger: "bg-red-500/10 text-red-700",
				info: "bg-blue-500/10 text-blue-700",
				neutral: "bg-base-500/10 text-base-600",
			},
		},
		defaultVariants: {
			variant: "neutral",
		},
	},
)

type StatusVariant = VariantProps<typeof statusVariants>["variant"]
type StatusState = "static" | "pulse" | "loading" | "offline"

type StatusDotProps = ComponentProps<"span"> &
	VariantProps<typeof statusVariants> & {
		state?: StatusState
	}

function StatusDot({
	variant = "neutral",
	state = "static",
	className,
	...props
}: StatusDotProps) {
	const v = variant ?? "neutral"

	if (state === "loading") {
		return (
			<span
				data-slot="status-dot"
				data-state="loading"
				role="status"
				aria-label="Loading"
				className={cn(
					"inline-block size-2 animate-spin rounded-full border-[1.5px] border-t-transparent",
					ringColor[v],
					className,
				)}
				{...props}
			/>
		)
	}

	if (state === "offline") {
		return (
			<span
				data-slot="status-dot"
				data-state="offline"
				className={cn("inline-block size-1.5 rounded-full border-[1.5px]", ringColor[v], className)}
				{...props}
			/>
		)
	}

	return (
		<span
			data-slot="status-dot"
			data-state={state}
			className={cn("relative inline-block size-1.5 rounded-full", dotColor[v], className)}
			{...props}
		>
			<span className={cn("absolute -inset-0.5 rounded-full opacity-20", dotColor[v])} aria-hidden />
			{state === "pulse" && (
				<span className={cn("absolute inset-0 animate-ping rounded-full opacity-70", dotColor[v])} aria-hidden />
			)}
		</span>
	)
}

type StatusBadgeProps = ComponentProps<"span"> &
	VariantProps<typeof badgeVariants> & {
		state?: StatusState
	}

function StatusBadge({
	variant = "neutral",
	state = "static",
	className,
	children,
	...props
}: StatusBadgeProps) {
	return (
		<span
			data-slot="status-badge"
			className={cn(badgeVariants({ variant, className }))}
			{...props}
		>
			<StatusDot variant={variant} state={state} />
			{children}
		</span>
	)
}

export { StatusDot, StatusBadge, statusVariants, badgeVariants }
