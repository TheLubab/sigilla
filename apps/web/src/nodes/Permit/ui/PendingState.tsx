"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Loading03Icon } from "@hugeicons/core-free-icons";

export function PendingState() {
	return (
		<div className="flex items-center justify-center gap-1.5">
			<HugeiconsIcon icon={Loading03Icon} className="h-3.5 w-3.5 animate-spin text-muted" />
			<span className="text-xxs font-medium text-muted">Publishing…</span>
		</div>
	);
}
