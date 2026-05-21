"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Copy01Icon, Tick01Icon } from "@hugeicons/core-free-icons";

export function FieldRow({
	label,
	value,
}: {
	label: string;
	value: string;
}) {
	return (
		<div className="flex flex-col gap-1">
			<div className="text-[10px] uppercase tracking-wider text-muted">
				{label}
			</div>
			<div className="break-all rounded border border-line bg-bg px-2.5 py-1.5 font-mono text-xs text-ink">
				{value}
			</div>
		</div>
	);
}

export function CopyFieldRow({
	label,
	value,
}: {
	label: string;
	value: string;
}) {
	const [copied, setCopied] = useState(false);

	const copy = () => {
		navigator.clipboard.writeText(value).then(() => {
			setCopied(true);
			setTimeout(() => setCopied(false), 1500);
		});
	};

	const truncated =
		value.length > 14
			? `${value.slice(0, 6)}…${value.slice(-4)}`
			: value;

	return (
		<div className="flex items-center gap-2">
			<span className="shrink-0 text-[10px] uppercase tracking-wider text-muted">
				{label}
			</span>
			<span
				className="min-w-0 flex-1 truncate font-mono text-xs text-ink"
				title={value}
			>
				{truncated}
			</span>
			<button
				type="button"
				onClick={copy}
				className="shrink-0 text-muted transition-colors hover:text-ink"
				title="Copy"
			>
				<HugeiconsIcon
					icon={copied ? Tick01Icon : Copy01Icon}
					className="h-3 w-3"
					strokeWidth={2.5}
				/>
			</button>
		</div>
	);
}
