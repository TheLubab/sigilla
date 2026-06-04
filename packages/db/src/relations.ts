import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
	users: {
		indexedAgencies: r.many.indexedAgencies(),
	},

	indexedAgencies: {
		owner: r.one.users({
			from: r.indexedAgencies.capOwnerAddress,
			to: r.users.suiAddress,
		}),
		permits: r.many.indexedPermits(),
		uses: r.many.indexedPermitsUses(),
		nodes: r.many.agencyNodes(),
	},

	agencyNodes: {
		agency: r.one.indexedAgencies({
			from: r.agencyNodes.agencyId,
			to: r.indexedAgencies.suiId,
		}),
		wallet: r.one.agentWallets({
			from: r.agencyNodes.id,
			to: r.agentWallets.agentNodeId,
		}),
		runs: r.many.runs(),
	},

	agentWallets: {
		agentNode: r.one.agencyNodes({
			from: r.agentWallets.agentNodeId,
			to: r.agencyNodes.id,
		}),
	},

	runs: {
		agent: r.one.agencyNodes({
			from: r.runs.agentNodeId,
			to: r.agencyNodes.id,
		}),
	},

	indexedPermits: {
		agency: r.one.indexedAgencies({
			from: r.indexedPermits.agencyId,
			to: r.indexedAgencies.suiId,
		}),
		caps: r.many.indexedPermitCaps(),
		uses: r.many.indexedPermitsUses(),
	},

	indexedPermitCaps: {
		permit: r.one.indexedPermits({
			from: r.indexedPermitCaps.permitId,
			to: r.indexedPermits.suiId,
		}),
	},

	indexedPermitsUses: {
		agency: r.one.indexedAgencies({
			from: r.indexedPermitsUses.agencyId,
			to: r.indexedAgencies.suiId,
		}),
		permit: r.one.indexedPermits({
			from: r.indexedPermitsUses.permitId,
			to: r.indexedPermits.suiId,
		}),
	},
}));
