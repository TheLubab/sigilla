import { useQuery } from "@tanstack/react-query";

export function usePrices() {
	return useQuery<Record<string, number>>({
		queryKey: ["prices"],
		queryFn: () =>
			fetch("/api/prices").then((r) => r.json()),
		refetchInterval: 15_000,
		staleTime: 10_000,
	});
}
