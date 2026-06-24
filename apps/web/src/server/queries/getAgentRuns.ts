"use server";

import { and, desc, eq, lt } from "drizzle-orm";
import { db } from "@/lib/db";
import { agencyNodes, runs, type RunStatus } from "@sigil/db";

export interface AgentRunEvent {
	id: string;
	agentNodeId: string;
	agentLabel: string;
	status: RunStatus;
	source: string;
	/** Model decision / action taken (set for completed + held ticks). */
	summary: string | null;
	/** Failure reason (set for failed ticks). */
	errorMessage: string | null;
	txDigest: string | null;
	/** Epoch ms of the tick, as a string for stable sorting with on-chain events. */
	timestampMs: string;
}

export interface AgentRunPage {
	runs: AgentRunEvent[];
	nextCursor: string | null;
}

const PAGE_SIZE = 50;

/**
 * Off-chain tick history for an agency's agents: every run the worker started,
 * including held (no-op) ticks and failures that never reached the chain. This
 * is the half of the activity story `getAgencyActivity` (on-chain events) can't
 * tell — so the user sees the agent reasoning and stumbling, not just its wins.
 */
export async function getAgentRuns(
	agencyId: string,
	cursor?: string | null,
): Promise<AgentRunPage> {
	const cursorDate = cursor ? new Date(Number(cursor)) : null;

	const rows = await db
		.select({
			id: runs.id,
			agentNodeId: runs.agentNodeId,
			agentLabel: agencyNodes.label,
			status: runs.status,
			source: runs.source,
			summary: runs.summary,
			errorMessage: runs.errorMessage,
			txDigest: runs.txDigest,
			startedAt: runs.startedAt,
		})
		.from(runs)
		.innerJoin(agencyNodes, eq(runs.agentNodeId, agencyNodes.id))
		.where(
			cursorDate === null
				? eq(agencyNodes.agencyId, agencyId)
				: and(
						eq(agencyNodes.agencyId, agencyId),
						lt(runs.startedAt, cursorDate),
					),
		)
		.orderBy(desc(runs.startedAt))
		.limit(PAGE_SIZE);

	const items = rows.map((r) => ({
		id: r.id,
		agentNodeId: r.agentNodeId,
		agentLabel: r.agentLabel,
		status: r.status,
		source: r.source,
		summary: r.summary,
		errorMessage: r.errorMessage,
		txDigest: r.txDigest,
		timestampMs: r.startedAt.getTime().toString(),
	}));

	const last = rows[rows.length - 1];
	const nextCursor =
		rows.length === PAGE_SIZE && last ? last.startedAt.getTime().toString() : null;

	return { runs: items, nextCursor };
}
