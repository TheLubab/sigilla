import { eq } from "drizzle-orm";
import type { Db } from "@sigil/db";
import { runs } from "@sigil/db";
import type { FireEvent } from "@sigil/queue";

export type RunRecord = { id: string };

export async function startRun(
	db: Db,
	event: FireEvent,
	bullJobId: string | null,
): Promise<RunRecord> {
	const rows = await db
		.insert(runs)
		.values({
			agentNodeId: event.agentNodeId,
			triggerNodeId: event.triggerNodeId,
			source: event.source,
			status: "running",
			bullJobId,
			// Always use now, not event.triggeredAt — for cron, the same payload
			// fires every tick so its embedded timestamp is stale.
			startedAt: new Date(),
		})
		.returning({ id: runs.id });
	const row = rows[0];
	if (!row) throw new Error("Failed to insert run");
	return row;
}

export async function completeRun(
	db: Db,
	runId: string,
	txDigest: string | null,
	summary?: string | null,
): Promise<void> {
	await db
		.update(runs)
		.set({
			status: "completed",
			txDigest,
			summary: summary ?? null,
			finishedAt: new Date(),
		})
		.where(eq(runs.id, runId));
}

export async function failRun(db: Db, runId: string, error: unknown): Promise<void> {
	const message = error instanceof Error ? error.message : String(error);
	await db
		.update(runs)
		.set({ status: "failed", errorMessage: message, finishedAt: new Date() })
		.where(eq(runs.id, runId));
}
