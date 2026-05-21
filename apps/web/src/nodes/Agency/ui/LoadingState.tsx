"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Loading03Icon } from "@hugeicons/core-free-icons";

export function LoadingState() {
	return (
		<main className="relative z-50 flex min-h-35 flex-col items-center justify-center gap-2 p-4">
			<HugeiconsIcon
				icon={Loading03Icon}
				className="h-6 w-6 text-cyan-700 animate-spin opacity-80"
			/>
			<span className="text-xxs font-semibold uppercase tracking-wider opacity-40">
				Publishing
			</span>
		</main>
	);
}
