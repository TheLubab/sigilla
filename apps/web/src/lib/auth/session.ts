import { cookies } from "next/headers";
import { users } from "@sigil/db";
import { eq } from "drizzle-orm";
import { authConfig } from "./config";
import { verifyToken, type SessionClaims } from "./tokens";
import { db } from "@/lib/db";
import { cache } from "react";

/** Full check: valid token AND user exists in DB. */
export const getSession = cache(async () => {
	const claims = await verifyToken<SessionClaims>(
		(await cookies()).get(authConfig.sessionCookie)?.value,
	);
	if (!claims) return null;
	const [user] = await db.select().from(users).where(eq(users.id, claims.sub));
	return user ?? null;
});

export async function requireSession() {
	const user = await getSession();
	if (!user) throw new Error("Unauthorized");
	return user;
}
