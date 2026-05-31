import { useState, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Info, PlusIcon, XIcon } from "@phosphor-icons/react/dist/ssr";

export function InfoIcon({ text }: { text: string }) {
	const [open, setOpen] = useState(false);
	const [pos, setPos] = useState({ top: 0, left: 0 });
	const ref = useRef<HTMLButtonElement>(null);

	const show = () => {
		if (!ref.current) return;
		const r = ref.current.getBoundingClientRect();
		const TOOLTIP_W = 240;
		const left = Math.min(r.left, window.innerWidth - TOOLTIP_W - 8);
		setPos({ top: r.bottom + 6, left: Math.max(8, left) });
		setOpen(true);
	};

	return (
		<>
			<button
				ref={ref}
				type="button"
				className="inline-flex shrink-0 cursor-help items-center justify-center text-base-400 transition-colors hover:text-base-700 focus-visible:outline-none"
				onMouseEnter={show}
				onMouseLeave={() => setOpen(false)}
				onFocus={show}
				onBlur={() => setOpen(false)}
				aria-label={text}
			>
				<Info className="h-3.5 w-3.5" weight="fill" />
			</button>
			{open && typeof document !== "undefined" &&
				createPortal(
					<div
						className="pointer-events-none fixed z-[1000] w-[240px] rounded-md border border-base-200 bg-base-50 px-3 py-2.5 text-xs leading-relaxed text-base-700 shadow-lg"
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
							<PlusIcon className="h-3 w-3" weight="bold" />
						</button>
					)}
					{onRemove && (
						<button
							type="button"
							onClick={onRemove}
							className="rounded p-0.5 text-muted transition-colors hover:bg-black/5 hover:text-danger"
						>
							<XIcon className="h-3 w-3" weight="bold" />
						</button>
					)}
				</div>
			</div>
			{children}
		</div>
	);
}
