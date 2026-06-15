import { cn } from "@/lib/utils";

/** Deterministic 0-359 hue derived from a string + seed offset. */
function hue(str: string, seed: number) {
	let h = seed;
	for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
	return h % 360;
}

/**
 * A small gradient blob deterministically derived from a Sui address, so the
 * same wallet always renders the same avatar (cheap stand-in for a blockie).
 */
export function AddressAvatar({
	address,
	className,
}: {
	address: string;
	className?: string;
}) {
	const a = hue(address, 7);
	const b = hue(address, 113);
	return (
		<span
			aria-hidden
			className={cn("inline-block shrink-0 rounded-full", className)}
			style={{
				background: `linear-gradient(135deg, hsl(${a} 85% 60%), hsl(${b} 80% 45%))`,
			}}
		/>
	);
}
