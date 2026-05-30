"use client";

import { useQuery } from "@tanstack/react-query";
import { getAgencyLive, type AgencyLive } from "@/server/queries/getAgencyLive";

export type { AgencyLive, AgencyLivePermit } from "@/server/queries/getAgencyLive";

export function useAgencyLive(agencyId: string | undefined, opts?: { initialData?: AgencyLive }) {
	return useQuery({
		queryKey: ["agency-live", agencyId],
		queryFn: () => getAgencyLive(agencyId!),
		enabled: !!agencyId,
		staleTime: 10_000,
		refetchInterval: 15_000,
		initialData: opts?.initialData,
	});
}
