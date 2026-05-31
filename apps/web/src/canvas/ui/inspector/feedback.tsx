import { CircleNotchIcon } from "@phosphor-icons/react/dist/ssr";

export function DeployingNotice() {
	return (
		<div className="flex items-center gap-2 rounded border border-accent/30 bg-accent/10 px-2.5 py-2 text-xs text-accent">
			<CircleNotchIcon className="h-3.5 w-3.5 shrink-0 animate-spin" weight="bold" />
			Publishing transaction…
		</div>
	);
}

export function ErrorBanner({ message }: { message: string }) {
	return (
		<div className="rounded border border-danger/40 bg-danger/10 px-2.5 py-2 text-xs text-danger">
			{message}
		</div>
	);
}

export function EmptyRow({ message }: { message: string }) {
	return <p className="text-xs text-muted">{message}</p>;
}
