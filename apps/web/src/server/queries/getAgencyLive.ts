"use server";

import { db } from "@/lib/db";
import type { AgencyBalances, AgencyObjects, PermitPolicies } from "@sigil/db";

export interface AgencyLivePermit {
	permitId: string;
	expiresAtMs: string;
	policies: PermitPolicies;
	caps: { capId: string; isRevoked: boolean }[];
	lastCheckpoint: string;
}

export interface AgencyLive {
	agencyId: string;
	capOwnerAddress: string;
	ownerCapId: string | null;
	balances: AgencyBalances;
	objects: AgencyObjects;
	lastCheckpoint: string;
	permits: AgencyLivePermit[];
}

export async function getAgencyLive(agencyId: string): Promise<AgencyLive | null> {
	const row = await db.query.indexedAgencies.findFirst({
		where: { suiId: agencyId },
		columns: {
			suiId: true,
			capOwnerAddress: true,
			ownerCapId: true,
			balances: true,
			objects: true,
			lastCheckpoint: true,
		},
		with: {
			permits: {
				columns: { suiId: true, expiresAtMs: true, policies: true, lastCheckpoint: true },
				with: {
					caps: { columns: { capId: true, isRevoked: true } },
				},
			},
		},
	});
	if (!row) return null;
	return {
		agencyId: row.suiId,
		capOwnerAddress: row.capOwnerAddress,
		ownerCapId: row.ownerCapId,
		balances: row.balances ?? {},
		objects: row.objects ?? {},
		lastCheckpoint: row.lastCheckpoint.toString(),
		permits: row.permits.map((p) => ({
			permitId: p.suiId,
			expiresAtMs: p.expiresAtMs.toString(),
			policies: p.policies ?? {},
			caps: p.caps,
			lastCheckpoint: p.lastCheckpoint.toString(),
		})),
	};
}
