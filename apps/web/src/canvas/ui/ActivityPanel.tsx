"use client";

import { useQuery } from "@tanstack/react-query";
import { getAgencyActivity, type ActivityPage } from "@/server/queries/getAgencyActivity";

function shortId(id: string) {
	if (id.length <= 14) return id;
	return `${id.slice(0, 6)}…${id.slice(-4)}`;
}

function shortEventType(eventType: string): string {
	// "0x…::deepbook_swap_adapter::SwapExecuted" → "deepbook_swap_adapter::SwapExecuted"
	const parts = eventType.split("::");
	return parts.slice(-2).join("::");
}

function relTime(msStr: string): string {
	const ms = Number(msStr);
	const diff = Date.now() - ms;
	if (diff < 60_000) return `${Math.max(0, Math.floor(diff / 1000))}s ago`;
	if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
	if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
	return `${Math.floor(diff / 86_400_000)}d ago`;
}

export function ActivityPanel({ canvasId }: { canvasId: string | null }) {
	// canvasId here is the on-chain agencyId in the v2 routes; the legacy
	// `/api/canvases/[id]/activity` endpoint is gone, replaced by the
	// agency-scoped endpoint below.
	const { data, isLoading } = useQuery<ActivityPage>({
		queryKey: ["agency-activity", canvasId],
		queryFn: () => getAgencyActivity(canvasId!),
		enabled: !!canvasId,
		refetchInterval: 10_000,
		staleTime: 5_000,
	});

	const events = data?.events ?? [];

	return (
		<div className="flex h-44 flex-col border-t border-line bg-panel">
			<div className="flex items-center justify-between border-b border-line px-3 py-2">
				<div className="text-xs uppercase tracking-wider text-muted">
					Activity
				</div>
				<div className="text-xs text-muted">
					{isLoading
						? "loading…"
						: events.length === 0
							? "waiting for chain events…"
							: `${events.length} recent`}
				</div>
			</div>
			<div className="flex-1 overflow-auto p-3 font-mono text-xs">
				{events.length === 0 ? (
					<p className="text-muted">No activity yet. Deploy a permit to see events stream in here.</p>
				) : (
					<ul className="flex flex-col gap-1">
						{events.map((e) => (
							<li key={e.id} className="flex items-baseline gap-3 text-muted">
								<span className="shrink-0 w-14 text-right opacity-70">{relTime(e.timestampMs)}</span>
								<span className="shrink-0 text-ink">{shortEventType(e.eventType)}</span>
								<span className="shrink-0 opacity-60">permit {shortId(e.permitId)}</span>
								<span className="shrink-0 opacity-60">by {shortId(e.sender)}</span>
							</li>
						))}
					</ul>
				)}
			</div>
		</div>
	);
}
