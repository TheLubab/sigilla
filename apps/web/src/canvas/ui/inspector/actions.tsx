import { cn } from "@/lib/utils";

export function AddButton({
	onClick,
	disabled,
	exhausted,
	label,
}: {
	onClick: () => void;
	disabled?: boolean;
	exhausted?: boolean;
	label: string;
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			disabled={disabled || exhausted}
			className={cn(
				"text-xs transition-colors",
				disabled || exhausted
					? "cursor-not-allowed text-muted/50"
					: "text-muted hover:text-accent",
			)}
		>
			{exhausted ? `All ${label} added` : `+ ${label}`}
		</button>
	);
}
