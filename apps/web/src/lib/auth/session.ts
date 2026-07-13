import { cookies } from "next/headers";
import { users } from "@sigil/db";
import { eq } from "drizzle-orm";
import { authConfig } from "./config";
import { verifyToken, type SessionClaims } from "./tokens";
import { db } from "@/lib/db";
import { cache } from "react";

/** Full check: valid token AND user exists in DB. */
export const getSession = cache(async () => {
	const jar = await cookies();
	const raw = jar.get(authConfig.sessionCookie)?.value;
	const claims = await verifyToken<SessionClaims>(raw);

	// Cookie present but token invalid (expired / tampered) — purge it so the
	// browser doesn't keep replaying a dead cookie. Wrapped in try/catch because
	// Next.js disallows cookie writes during Server Component renders; Route
	// Handlers and Server Actions allow it.
	if (!claims && raw) {
		try {
			jar.delete(authConfig.sessionCookie);
		} catch {
			// no-op during Server Component render
		}
		return null;
	}

	if (!claims) return null;
	const [user] = await db.select().from(users).where(eq(users.id, claims.sub));
	return user ?? null;
});

export async function requireSession() {
	const user = await getSession();
	if (!user) throw new Error("Unauthorized");
	return user;
}
