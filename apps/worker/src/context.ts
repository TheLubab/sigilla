import type {
	AgencyNodeConfig,
	AgencyNodeKind,
	Db,
	PermitPolicies,
} from "@sigil/db";

export type AgentRow = {
	id: string;
	kind: AgencyNodeKind;
	label: string;
	config: AgencyNodeConfig;
};

export type PermitRow = {
	suiId: string;
	agencyId: string;
	policies: PermitPolicies;
	expiresAtMs: bigint;
};

export type WalletRow = {
	id: string;
	suiAddress: string;
	encryptedPrivateKey: string;
};

export type RunContext = {
	agent: AgentRow;
	permit: PermitRow | null;
	permitCapId: string | null;
	wallet: WalletRow | null;
};

export async function loadRunContext(
	db: Db,
	agentNodeId: string,
): Promise<RunContext> {
	const agent = await db.query.agencyNodes.findFirst({
		where: { id: agentNodeId },
		columns: { id: true, kind: true, label: true, config: true },
		with: {
			wallet: {
				columns: { id: true, suiAddress: true, encryptedPrivateKey: true },
			},
		},
	});
	if (!agent) throw new Error(`Agent ${agentNodeId} not found`);

	const cfg = agent.config as { permitId?: string; permitCapId?: string };
	let permit: PermitRow | null = null;
	if (cfg.permitId) {
		const p = await db.query.indexedPermits.findFirst({
			where: { suiId: cfg.permitId },
			columns: { suiId: true, agencyId: true, policies: true, expiresAtMs: true },
		});
		if (p) {
			permit = {
				suiId: p.suiId,
				agencyId: p.agencyId,
				policies: (p.policies ?? {}) as PermitPolicies,
				expiresAtMs: p.expiresAtMs,
			};
		}
	}

	return {
		agent: {
			id: agent.id,
			kind: agent.kind,
			label: agent.label,
			config: agent.config,
		},
		permit,
		permitCapId: cfg.permitCapId ?? null,
		wallet: agent.wallet ?? null,
	};
}
