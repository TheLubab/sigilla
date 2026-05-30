import { HugeiconsIcon } from "@hugeicons/react";
import { MoneySafeIcon } from "@hugeicons/core-free-icons";

import { requireSession } from "@/lib/auth/session";
import { AgencyCard } from "./agency-card";
import { CreateAgencyButton } from "./create-agency-button";
import { getMyAgencies } from "./data";

export default async function AgenciesPage() {
	const user = await requireSession();
	const agencies = await getMyAgencies(user.suiAddress);
	const isEmpty = agencies.length === 0;

	return (
		<div className="mx-auto w-full max-w-7xl px-2 py-16 relative">
			<div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-50 rounded-3xl bg-linear-to-b opacity-90 from-lime-400 via-green-200 to-transparent blur-3xl pointer-events-none" />

			<header className="flex items-end justify-between gap-4 mb-24 mt-16 relative z-10">
				<h1 className="text-4xl font-bold tracking-tight text-ink">
					Agentic Workflows
				</h1>
				{!isEmpty && <CreateAgencyButton />}
			</header>

			{isEmpty ? (
				<EmptyState />
			) : (
				<section className="mt-8 grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3 relative z-10">
					{agencies.map((agency) => (
						<AgencyCard key={agency.suiId} agency={agency} />
					))}
				</section>
			)}
		</div>
	);
}

function EmptyState() {
	return (
		<div className="mt-12 flex flex-col items-center justify-center rounded-3xl border border-dashed relative z-10 border-line bg-canvas px-6 py-20 text-center">
			<div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-bg text-accent">
				<HugeiconsIcon icon={MoneySafeIcon} className="h-7 w-7" />
			</div>
			<h2 className="mt-5 text-lg font-semibold tracking-tight text-ink">
				No agencies yet
			</h2>
			<p className="mt-1.5 max-w-sm text-sm text-ink-soft">
				An agency is a wallet that holds funds. Create one to start composing
				permits and agents.
			</p>
			<CreateAgencyButton variant="empty" />
		</div>
	);
}
