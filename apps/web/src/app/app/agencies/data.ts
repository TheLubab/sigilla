import { db } from "@/lib/db";

/**
 * Indexer-backed list of Agencies the connected wallet controls.
 */
export async function getMyAgencies(suiAddress: string) {
	return db.query.indexedAgencies.findMany({
		where: { capOwnerAddress: suiAddress },
		orderBy: { createdAt: "desc" },
	});
}

export type MyAgency = Awaited<ReturnType<typeof getMyAgencies>>[number];
