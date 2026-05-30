import { db } from "./_common/db";
import { indexerState } from "@sigil/db";
import { eq } from "drizzle-orm";

const KEY = "checkpoints";

export async function loadCursor(): Promise<bigint | null> {
	const rows = await db
		.select({ checkpoint: indexerState.checkpoint })
		.from(indexerState)
		.where(eq(indexerState.key, KEY))
		.limit(1);
	return rows[0]?.checkpoint ?? null;
}

export async function saveCursor(seq: bigint): Promise<void> {
	await db
		.insert(indexerState)
		.values({ key: KEY, checkpoint: seq })
		.onConflictDoUpdate({
			target: indexerState.key,
			set: { checkpoint: seq, updatedAt: new Date() },
		});
}
