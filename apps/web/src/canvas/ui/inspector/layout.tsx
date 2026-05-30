import { useState, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import { PlusSignIcon, Cancel01Icon } from "@hugeicons/core-free-icons";

export function InfoIcon({ text }: { text: string }) {
	const [open, setOpen] = useState(false);
	const [pos, setPos] = useState({ top: 0, left: 0 });
	const ref = useRef<HTMLSpanElement>(null);

	const show = () => {
		if (!ref.current) return;
		const r = ref.current.getBoundingClientRect();
		const TOOLTIP_W = 240;
		// Pop down-right by default; nudge leftward if it would overflow the viewport.
		const left = Math.min(r.left, window.innerWidth - TOOLTIP_W - 8);
		setPos({ top: r.bottom + 6, left: Math.max(8, left) });
		setOpen(true);
	};

	return (
		<>
			<span
				ref={ref}
				className="inline-flex h-3.5 w-3.5 cursor-help items-center justify-center rounded-full border border-muted/40 text-[10px] font-semibold leading-none text-muted/70 transition-colors hover:border-ink hover:text-ink"
				onMouseEnter={show}
				onMouseLeave={() => setOpen(false)}
				onFocus={show}
				onBlur={() => setOpen(false)}
				tabIndex={0}
				aria-label={text}
			>
				i
			</span>
			{open && typeof document !== "undefined" &&
				createPortal(
					<div
						className="pointer-events-none fixed z-[1000] w-[240px] rounded-md bg-ink px-2.5 py-2 text-xs font-normal leading-relaxed text-bg shadow-lg"
						style={{ top: pos.top, left: pos.left }}
					>
						{text}
					</div>,
					document.body
				)}
		</>
	);
}

export function InspectorSection({
	label,
	info,
	badge,
	children,
	onAdd,
	onRemove,
}: {
	label: string;
	info?: string;
	badge?: ReactNode;
	children: ReactNode;
	onAdd?: () => void;
	onRemove?: () => void;
}) {
	return (
		<div className="flex flex-col gap-2 pt-1">
			<div className="-mx-3 h-px bg-line" />
			<div className="flex items-center justify-between">
				<div className="flex items-center gap-1.5">
					<span className="text-[9px] font-bold uppercase tracking-widest text-muted">
						{label}
					</span>
					{info && <InfoIcon text={info} />}
					{badge}
				</div>
				<div className="flex items-center gap-0.5">
					{onAdd && (
						<button
							type="button"
							onClick={onAdd}
							className="rounded p-0.5 text-muted transition-colors hover:bg-black/5 hover:text-ink"
						>
							<HugeiconsIcon icon={PlusSignIcon} className="h-3 w-3" strokeWidth={2.5} />
						</button>
					)}
					{onRemove && (
						<button
							type="button"
							onClick={onRemove}
							className="rounded p-0.5 text-muted transition-colors hover:bg-black/5 hover:text-danger"
						>
							<HugeiconsIcon icon={Cancel01Icon} className="h-3 w-3" strokeWidth={2.5} />
						</button>
					)}
				</div>
			</div>
			{children}
		</div>
	);
}
