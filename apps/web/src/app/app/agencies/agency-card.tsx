"use client";

import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight02Icon } from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";
import { StatusBadge } from "@/ui/status";
import { useQuery } from "@tanstack/react-query";
import type { CanvasWithAgency } from "./data";
import { useCurrentClient } from "@mysten/dapp-kit-react";
import { usePrices } from "@/hooks/usePrices";
import { COINS, network } from "@/config";
import { useMemo } from "react";


export type AgencyStatus = "active" | "draft";

function shortId(id: string) {
	return `${id.slice(0, 6)}…${id.slice(-4)}`;
}

export function AgencyCard({ canvas }: { canvas: CanvasWithAgency }) {
	const client = useCurrentClient();
	const { data: balanceData, isLoading: balancesLoading } = useQuery({
		queryKey: ["agency-balances", canvas.agencyId],
		queryFn: () => client.listBalances({
			owner: canvas.agencyId!,
		}),
		refetchInterval: 15_000,
		enabled: !!canvas.agencyId,
	});
	const { data: prices, isLoading: pricesLoading } = usePrices();

	const balances = useMemo(() => {
		const list = balanceData?.balances ?? [];
		const byType = Object.fromEntries(
			Object.entries(COINS).map(([key, c]) => [c.type, { ...c, key }]),
		);
		return list.map((b) => {
			const coin = byType[b.coinType];
			if (!coin) {
				console.warn(`INFORM DEVELOPER: Not supported ${network} coin: ${b.coinType}`);
				return null;
			}
			const amount = Number(b.balance) / 10 ** coin.decimals;
			const price = prices?.[coin.key];
			return {
				coinType: b.coinType,
				symbol: coin.symbol || coin.key,
				iconUrl: coin.iconUrl,
				amount,
				usd: price != null ? amount * price : null,
			};
		}).filter((v) => !!v);
	}, [balanceData, prices]);

	const totalUsd = useMemo(
		() => balances.reduce((sum, r) => sum + (r.usd ?? 0), 0),
		[balances],
	);

	const status = canvas.agency ? "active" : "draft";
	const statusVariant = status === "draft" ? "neutral" : "success";
	const statusState = status === "draft" ? "static" : "static";

	const totalDisplay =
		totalUsd !== null
			? `$${totalUsd.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
			: "—";

	return (
		<Link
			href={`/app/agency/${canvas.id}`}
			className={cn(
				"group flex min-w-xs flex-col rounded-4xl border border-base-50 bg-base-50 p-8 pb-6",
				"transition-colors duration-150 hover:border-base-200",
				"focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
			)}
		>
			{/* Header */}
			<div className="flex items-start justify-between gap-3">
				<div>
					<h3 className="truncate text-lg font-semibold leading-tight tracking-tight">
						{canvas.name}
					</h3>
					<p className="mt-1 font-mono text-xs opacity-60">
						{canvas.agencyId && shortId(canvas.agencyId)}
					</p>
				</div>
				<StatusBadge className="uppercase" variant={statusVariant} state={statusState} >
					{status}
				</StatusBadge>
			</div>

			<div className="mt-6 mb-10">
				<div className="text-2xl font-bold tracking-tight tabular-nums">
					{pricesLoading ? "-" : totalDisplay}
				</div>

				{(!balancesLoading && balances.length > 0) && (
					<ul className="mt-3 flex gap-1.5">
						{balances.map((b) => (
							<li
								key={b.symbol}
								className="font-mono bg-base-100 tabular-nums opacity-70 py-0.5 px-1 rounded-full text-xs font-medium"
							>
								{b.amount.toLocaleString()} {b.symbol}
							</li>
						))}
					</ul>
				)}
			</div>

			{/* Footer */}
			<div className="mt-auto flex items-center justify-between">
				<div className="flex items-center gap-5">
					<span className="flex items-baseline gap-1.5">
						<span className="text-sm font-semibold tabular-nums text-slate-900">
							{1}
						</span>
						<span className="text-xs text-slate-400">Permits</span>
					</span>
					<span className="flex items-baseline gap-1.5">
						<span className="text-sm font-semibold tabular-nums text-slate-900">
							{2}
						</span>
						<span className="text-xs text-slate-400">Agents</span>
					</span>
				</div>
				<span className="flex h-12 w-12 items-center justify-center rounded-full bg-base-900 text-base-50 base-700 group-hover:bg-accent">
					<HugeiconsIcon icon={ArrowRight02Icon} className="h-7 w-7" />
				</span>
			</div>
		</Link>
	);
}
