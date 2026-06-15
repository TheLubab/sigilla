"use server";

import { eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { agencyNodes } from "@sigil/db";
import type { AgencyNodeKind, AgencyNodeConfig } from "@sigil/db";
import { requireSession } from "@/lib/auth/session";

const TRIGGER_KINDS: AgencyNodeKind[] = ["cron", "manual", "oracle", "webhook"];

export async function createAgencyNode(
	agencyId: string,
	kind: AgencyNodeKind,
	label: string,
	config: AgencyNodeConfig,
) {
	await requireSession();
	const rows = await db
		.insert(agencyNodes)
		.values({ agencyId, kind, label, config })
		.returning({ id: agencyNodes.id });
	const row = rows[0];
	if (!row) throw new Error('Failed to create node');
	return row.id;
}

export async function updateAgencyNode(
	id: string,
	updates: { label?: string; config?: AgencyNodeConfig },
) {
	await requireSession();
	await db
		.update(agencyNodes)
		.set({ ...(updates.label !== undefined && { label: updates.label }), ...(updates.config !== undefined && { config: updates.config }) })
		.where(eq(agencyNodes.id, id));
}

export async function deleteAgencyNode(id: string) {
	await requireSession();
	await db.delete(agencyNodes).where(eq(agencyNodes.id, id));
}

/**
 * Off-chain teardown after an agent's PermitCap is revoked on-chain. Deletes
 * every trigger wired to fire this agent (the worker reconciles cron schedulers
 * from the DB, and manual/webhook fires resolve their trigger row first, so
 * removing the rows stops all scheduled work) and marks the agent inactive by
 * clearing `capIssued`/`permitCapId` so `loadRunContext` sees no live cap.
 */
export async function deactivateAgentNode(agentNodeId: string) {
	await requireSession();

	const agent = await db.query.agencyNodes.findFirst({
		where: { id: agentNodeId },
		columns: { id: true, agencyId: true, config: true },
	});
	if (!agent) throw new Error("Agent node not found");

	const siblings = await db.query.agencyNodes.findMany({
		where: { agencyId: agent.agencyId },
		columns: { id: true, kind: true, config: true },
	});
	const triggerIds = siblings
		.filter(
			(n) =>
				TRIGGER_KINDS.includes(n.kind) &&
				(n.config as { agentNodeId?: string })?.agentNodeId === agentNodeId,
		)
		.map((n) => n.id);
	if (triggerIds.length > 0) {
		await db.delete(agencyNodes).where(inArray(agencyNodes.id, triggerIds));
	}

	const nextConfig = { ...(agent.config as Record<string, unknown>) };
	nextConfig.capIssued = false;
	delete nextConfig.permitCapId;
	await db
		.update(agencyNodes)
		.set({ config: nextConfig as AgencyNodeConfig })
		.where(eq(agencyNodes.id, agentNodeId));

	return { deletedTriggers: triggerIds.length };
}
