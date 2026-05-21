import { cn } from "@/lib/utils";
import type { HTMLAttributes, ReactNode } from "react";

type Variant = "success" | "warning" | "danger" | "info" | "neutral";
type State = "static" | "pulse" | "loading" | "offline";

const variants: Record<Variant, { dot: string; badge: string; ring: string }> = {
	success: {
		dot: "bg-emerald-500",
		ring: "border-emerald-500",
		badge: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
	},
	warning: {
		dot: "bg-amber-500",
		ring: "border-amber-500",
		badge: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
	},
	danger: {
		dot: "bg-red-500",
		ring: "border-red-500",
		badge: "bg-red-500/10 text-red-700 dark:text-red-300",
	},
	info: {
		dot: "bg-blue-500",
		ring: "border-blue-500",
		badge: "bg-blue-500/10 text-blue-700 dark:text-blue-300",
	},
	neutral: {
		dot: "bg-zinc-400",
		ring: "border-zinc-400",
		badge: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400",
	},
};

type DotProps = HTMLAttributes<HTMLSpanElement> & {
	variant?: Variant;
	state?: State;
};

export function StatusDot({ variant = "neutral", state = "static", className, ...rest }: DotProps) {
	const v = variants[variant];

	if (state === "loading") {
		return (
			<span
				role="status"
				aria-label="Loading"
				className={cn("inline-block size-2 rounded-full border-[1.5px] border-t-transparent animate-spin", v.ring, className)}
				{...rest}
			/>
		);
	}

	if (state === "offline") {
		return <span className={cn("inline-block size-1.5 rounded-full border-[1.5px]", v.ring, className)} {...rest} />;
	}

	return (
		<span className={cn("relative inline-block size-1.5 rounded-full", v.dot, className)} {...rest}>
			<span className={cn("absolute -inset-0.5 rounded-full opacity-20", v.dot)} aria-hidden />
			{state === "pulse" && (
				<span className={cn("absolute inset-0 rounded-full opacity-70 animate-ping", v.dot)} aria-hidden />
			)}
		</span>
	);
}

type BadgeProps = DotProps & { children?: ReactNode };

export function StatusBadge({ variant = "neutral", state = "static", className, children, ...rest }: BadgeProps) {
	return (
		<span
			className={cn(
				"inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium leading-tight",
				variants[variant].badge,
				className,
			)}
			{...rest}
		>
			<StatusDot variant={variant} state={state} />
			{children}
		</span>
	);
}
