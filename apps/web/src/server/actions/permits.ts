"use server";

import { db } from "@/lib/db";
import { indexedPermits } from "@sigil/db";
import { requireSession } from "@/lib/auth/session";

// Set (or clear) a permit's off-chain name. Upsert because the caller may name a
// permit the instant it's created — before the indexer has written its row. If
// the row is absent we insert a stub (real expiry/checkpoint get filled in by
// the indexer's `permitCreated` handler, which onConflictDoUpdate's everything
// except `name`). If present we just update the name.
export async function setPermitName(
  permitId: string,
  agencyId: string,
  name: string,
): Promise<void> {
  await requireSession();

  const trimmed = name.trim();
  const value = trimmed.length > 0 ? trimmed : null;

  await db
    .insert(indexedPermits)
    .values({ suiId: permitId, agencyId, name: value, lastCheckpoint: 0n })
    .onConflictDoUpdate({ target: indexedPermits.suiId, set: { name: value } });
}
