"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import type { ComponentPropsWithoutRef, ElementRef, ReactNode } from "react";
import { forwardRef } from "react";

import { cn } from "@/lib/utils";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

const DialogOverlay = forwardRef<
	ElementRef<typeof DialogPrimitive.Overlay>,
	ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
	<DialogPrimitive.Overlay
		ref={ref}
		className={cn(
			"fixed inset-0 z-50 bg-ink/30 backdrop-blur-sm",
			"data-[state=open]:animate-in data-[state=closed]:animate-out",
			"data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0",
			className,
		)}
		{...props}
	/>
));
DialogOverlay.displayName = "DialogOverlay";

interface DialogContentProps
	extends ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
	hideClose?: boolean;
}

export const DialogContent = forwardRef<
	ElementRef<typeof DialogPrimitive.Content>,
	DialogContentProps
>(({ className, children, hideClose, ...props }, ref) => (
	<DialogPrimitive.Portal>
		<DialogOverlay />
		<DialogPrimitive.Content
			ref={ref}
			className={cn(
				"fixed left-1/2 top-1/2 z-50 w-[min(94vw,440px)] -translate-x-1/2 -translate-y-1/2",
				"rounded-2xl border border-node-rim bg-node-bg shadow-[0_24px_64px_-24px_rgba(30,26,22,0.35)]",
				"data-[state=open]:animate-in data-[state=closed]:animate-out",
				"data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0",
				"data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95",
				className,
			)}
			{...props}
		>
			{children}
			{!hideClose && (
				<DialogPrimitive.Close
					className={cn(
						"absolute right-3 top-3 rounded-md p-1.5 text-node-muted transition-colors",
						"hover:bg-bg hover:text-ink focus-visible:outline-none",
						"focus-visible:ring-1 focus-visible:ring-accent",
					)}
				>
					<HugeiconsIcon
						icon={Cancel01Icon}
						className="h-3.5 w-3.5"
						strokeWidth={2.5}
					/>
					<span className="sr-only">Close</span>
				</DialogPrimitive.Close>
			)}
		</DialogPrimitive.Content>
	</DialogPrimitive.Portal>
));
DialogContent.displayName = "DialogContent";

export function DialogHeader({
	title,
	subtitle,
}: {
	title: string;
	subtitle?: ReactNode;
}) {
	return (
		<div className="border-b border-node-rim/70 px-5 py-4">
			<DialogPrimitive.Title className="text-sm font-semibold text-node-ink">
				{title}
			</DialogPrimitive.Title>
			{subtitle && (
				<DialogPrimitive.Description className="mt-1 text-[11.5px] text-node-muted">
					{subtitle}
				</DialogPrimitive.Description>
			)}
		</div>
	);
}

export function DialogBody({
	children,
	className,
}: {
	children: ReactNode;
	className?: string;
}) {
	return <div className={cn("space-y-4 px-5 py-4", className)}>{children}</div>;
}

export function DialogFooter({
	children,
	className,
}: {
	children: ReactNode;
	className?: string;
}) {
	return (
		<div
			className={cn(
				"flex items-center justify-end gap-2 border-t border-node-rim/70 bg-bg/40 px-5 py-3",
				className,
			)}
		>
			{children}
		</div>
	);
}
