"use client";

import { useState } from "react";

export function ExpiryPicker({ value, onChange }: { value: number; onChange: (ms: number) => void }) {
	const [expanded, setExpanded] = useState(value > 0);

	const localIso =
		value > 0
			? new Date(value - new Date().getTimezoneOffset() * 60000)
					.toISOString()
					.slice(0, 16)
			: "";

	if (!expanded) {
		return (
			<button
				type="button"
				onClick={() => {
					onChange(Date.now() + 30 * 24 * 60 * 60 * 1000);
					setExpanded(true);
				}}
				className="text-left text-xs text-muted transition-colors hover:text-ink"
			>
				No expiry — click to set
			</button>
		);
	}

	return (
		<div className="flex flex-col gap-1.5">
			<input
				type="datetime-local"
				value={localIso}
				onChange={(e) => onChange(new Date(e.target.value).getTime())}
				className="rounded border border-line bg-bg px-2 py-1.5 text-xs text-ink outline-none focus:border-accent"
			/>
			<button
				type="button"
				onClick={() => {
					onChange(0);
					setExpanded(false);
				}}
				className="text-left text-[10px] text-muted transition-colors hover:text-danger"
			>
				Remove expiry
			</button>
		</div>
	);
}
