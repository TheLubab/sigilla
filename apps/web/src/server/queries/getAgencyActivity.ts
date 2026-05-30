"use server";

import { desc, eq, and, lt } from "drizzle-orm";
import { db } from "@/lib/db";
import { indexedPermitsUses } from "@sigil/db";

export interface ActivityEvent {
	id: string;
	permitId: string;
	capId: string | null;
	eventType: string;
	sender: string;
	timestampMs: string;
	txDigest: string;
	data: Record<string, unknown>;
}

export interface ActivityPage {
	events: ActivityEvent[];
	nextCursor: string | null;
}

const PAGE_SIZE = 50;

export async function getAgencyActivity(
	agencyId: string,
	cursor?: string | null,
): Promise<ActivityPage> {
	const cursorVal = cursor ? BigInt(cursor) : null;

	const rows = await db
		.select({
			id: indexedPermitsUses.id,
			permitId: indexedPermitsUses.permitId,
			capId: indexedPermitsUses.capId,
			eventType: indexedPermitsUses.eventType,
			sender: indexedPermitsUses.sender,
			data: indexedPermitsUses.data,
			txDigest: indexedPermitsUses.txDigest,
			timestampMs: indexedPermitsUses.timestampMs,
		})
		.from(indexedPermitsUses)
		.where(
			cursorVal === null
				? eq(indexedPermitsUses.agencyId, agencyId)
				: and(
						eq(indexedPermitsUses.agencyId, agencyId),
						lt(indexedPermitsUses.timestampMs, cursorVal),
					),
		)
		.orderBy(desc(indexedPermitsUses.timestampMs))
		.limit(PAGE_SIZE);

	const events = rows.map((r) => ({
		...r,
		timestampMs: r.timestampMs.toString(),
	}));
	const nextCursor =
		rows.length === PAGE_SIZE ? rows[rows.length - 1]!.timestampMs.toString() : null;
	return { events, nextCursor };
}
