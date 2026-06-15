"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
	ArrowUpRightIcon,
	ArrowsLeftRightIcon,
	TrendUpIcon,
	TrendDownIcon,
	XCircleIcon,
	HandCoinsIcon,
	GearSixIcon,
	LightningIcon,
	ArrowSquareOutIcon,
} from "@phosphor-icons/react/dist/ssr";
import type { ComponentType } from "react";

import { getAgencyActivity, type ActivityPage } from "@/server/queries/getAgencyActivity";
import { useAgencyLive } from "@/canvas/nodes/Agency/hooks/useAgencyLive";
import { describeActivity, type ActivityKind } from "./describeActivity";
import { useDemoActivity, DEMO_PERMITS, DEMO_AGENTS } from "./demoActivity";
import { network } from "@/config";
import { cn } from "@/lib/utils";

function shortId(id: string) {
	if (id.length <= 14) return id;
	return `${id.slice(0, 6)}…${id.slice(-4)}`;
}

function relTime(msStr: string): string {
	const ms = Number(msStr);
	const diff = Date.now() - ms;
	if (diff < 60_000) return `${Math.max(0, Math.floor(diff / 1000))}s`;
	if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m`;
	if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h`;
	return `${Math.floor(diff / 86_400_000)}d`;
}

function absTime(msStr: string): string {
	return new Date(Number(msStr)).toLocaleString();
}

function explorerTxUrl(digest: string): string {
	return `https://suiscan.xyz/${network}/tx/${digest}`;
}

// Icon + tone per activity category. Tone leans semantic: outflows red, fills
// green, housekeeping muted.
type IconCmp = ComponentType<{ className?: string; weight?: "bold" }>;

const KIND_META: Record<ActivityKind, { Icon: IconCmp; tone: string }> = {
	spend: { Icon: ArrowUpRightIcon, tone: "text-danger-500" },
	swap: { Icon: ArrowsLeftRightIcon, tone: "text-primary-600" },
	"order-buy": { Icon: TrendUpIcon, tone: "text-primary-600" },
	"order-sell": { Icon: TrendDownIcon, tone: "text-danger-500" },
	cancel: { Icon: XCircleIcon, tone: "text-base-400" },
	settle: { Icon: HandCoinsIcon, tone: "text-accent-600" },
	admin: { Icon: GearSixIcon, tone: "text-base-400" },
	unknown: { Icon: LightningIcon, tone: "text-base-400" },
};

export function ActivityPanel({
	canvasId,
	demo,
}: {
	canvasId: string | null;
	/** Force the fake demo feed. Defaults to detecting `?demo` in the URL. */
	demo?: boolean;
}) {
	// Demo mode: synthesise a live feed for recordings (see demoActivity.ts).
	// Enabled by the `demo` prop or `?demo` in the URL.
	const [urlDemo, setUrlDemo] = useState(false);
	useEffect(() => {
		setUrlDemo(new URLSearchParams(window.location.search).has("demo"));
	}, []);
	const demoMode = demo ?? urlDemo;
	const demoEvents = useDemoActivity(demoMode);

	// canvasId here is the on-chain agencyId in the v2 routes.
	const { data, isLoading } = useQuery<ActivityPage>({
		queryKey: ["agency-activity", canvasId],
		queryFn: () => getAgencyActivity(canvasId!),
		enabled: !!canvasId && !demoMode,
		refetchInterval: 10_000,
		staleTime: 5_000,
	});

	// Reuse the cached agency-live data to resolve permit names + agent labels.
	const { data: live } = useAgencyLive(canvasId ?? undefined);

	const permitNames = useMemo(() => {
		const m = new Map<string, string>();
		for (const p of live?.permits ?? []) {
			if (p.name?.trim()) m.set(p.permitId, p.name.trim());
		}
		if (demoMode) for (const p of DEMO_PERMITS) m.set(p.id, p.name);
		return m;
	}, [live, demoMode]);

	const agentBySender = useMemo(() => {
		const m = new Map<string, string>();
		for (const n of live?.nodes ?? []) {
			const addr = (n.config as { hotWalletAddress?: string }).hotWalletAddress;
			if (addr) m.set(addr.toLowerCase(), n.label);
		}
		if (demoMode) for (const a of DEMO_AGENTS) m.set(a.address.toLowerCase(), a.label);
		return m;
	}, [live, demoMode]);

	const events = demoMode ? demoEvents : (data?.events ?? []);

	return (
		<div className="flex h-56 flex-col border-t border-base-200 bg-base-50">
			<div className="flex items-center justify-between border-b border-base-200 px-3 py-2">
				<div className="text-xs font-medium uppercase tracking-wider text-base-500">Activity</div>
				<div className="text-xxs text-base-400">
					{isLoading ? "loading…" : events.length === 0 ? "no events yet" : `${events.length} recent`}
				</div>
			</div>

			<div className="flex-1 overflow-auto p-1.5">
				{events.length === 0 ? (
					<p className="px-1.5 py-3 text-xs text-base-400">
						No activity yet. Once an agent acts under a permit, its on-chain actions stream in here.
					</p>
				) : (
					<ul className="flex flex-col">
						{events.map((e) => {
							const desc = describeActivity(e);
							const { Icon: KindIcon, tone } = KIND_META[desc.kind];
							const permitLabel = permitNames.get(e.permitId) ?? shortId(e.permitId);
							const agentLabel = agentBySender.get(e.sender.toLowerCase()) ?? shortId(e.sender);

							return (
								<li
									key={e.id}
									className="group flex items-start gap-2.5 rounded-lg px-1.5 py-1.5 hover:bg-base-100"
								>
									<span className={cn("mt-0.5 shrink-0", tone)}>
										<KindIcon className="size-3.5" weight="bold" />
									</span>

									<div className="min-w-0 flex-1">
										<div className="flex items-baseline gap-2">
											<span className="truncate text-xs font-medium text-base-800">{desc.title}</span>
											{desc.context && (
												<span className="shrink-0 text-xxs text-base-400">{desc.context}</span>
											)}
										</div>
										<div className="mt-0.5 flex items-center gap-1.5 text-xxs text-base-400">
											<span className="truncate">{permitLabel}</span>
											<span className="text-base-300">·</span>
											<span className="truncate">by {agentLabel}</span>
										</div>
									</div>

									<div className="flex shrink-0 items-center gap-1.5">
										<time className="tabular-nums text-xxs text-base-400" title={absTime(e.timestampMs)}>
											{relTime(e.timestampMs)}
										</time>
										<a
											href={explorerTxUrl(e.txDigest)}
											target="_blank"
											rel="noreferrer"
											title="View transaction"
											className="text-base-400 opacity-0 transition hover:text-base-700 group-hover:opacity-100"
										>
											<ArrowSquareOutIcon className="size-3.5" weight="bold" />
										</a>
									</div>
								</li>
							);
						})}
					</ul>
				)}
			</div>
		</div>
	);
}
