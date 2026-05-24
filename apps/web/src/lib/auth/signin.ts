import { cookies } from "next/headers";
import { verifyPersonalMessageSignature } from "@mysten/sui/verify";
import crypto from "crypto";
import { authConfig } from "./config";
import { signNonce, signSession, verifyToken } from "./tokens";
import { users } from "@sigil/db";
import { env } from "@/env";
import { db } from "@/lib/db";

/** build the challenge string, stash the nonce in a signed cookie. */
export async function issueChallenge(suiAddress: string) {
	const nonce = crypto.randomUUID();
	const message = authConfig.buildMessage(suiAddress, nonce);

	const token = await signNonce(suiAddress, nonce);
	(await cookies()).set(authConfig.nonceCookie, token, {
		httpOnly: true,
		secure: env.NEXT_PUBLIC_ENV === "production",
		sameSite: "strict",
		maxAge: 300,
		path: "/",
	});
	return { message };
}

/** rebuild the message from the stored nonce, verify, upsert, set session. */
export async function verifyAndCreateSession(input: {
	suiAddress: string;
	signature: string;
}) {
	const jar = await cookies();
	const nonceClaims = await verifyToken<{ suiAddress: string; nonce: string }>(
		jar.get(authConfig.nonceCookie)?.value,
	);
	if (!nonceClaims || nonceClaims.suiAddress !== input.suiAddress) {
		throw new Error("Nonce missing, expired, or mismatched");
	}

	const message = authConfig.buildMessage(input.suiAddress, nonceClaims.nonce);
	const bytes = new TextEncoder().encode(message);

	const publicKey = await verifyPersonalMessageSignature(bytes, input.signature);
	if (publicKey.toSuiAddress() !== input.suiAddress) {
		throw new Error("Signature does not match address");
	}

	const [user] = await db
		.insert(users)
		.values({ suiAddress: input.suiAddress })
		.onConflictDoUpdate({
			target: users.suiAddress,
			set: { suiAddress: input.suiAddress },
		})
		.returning();

	const session = await signSession({ sub: user!.id, suiAddress: user!.suiAddress });
	jar.set(authConfig.sessionCookie, session, {
		httpOnly: true,
		secure: env.NEXT_PUBLIC_ENV === "production",
		sameSite: "strict",
		maxAge: 60 * 60 * 24 * 7,
		path: "/",
	});
	jar.delete(authConfig.nonceCookie);
	return user;
}

export async function destroySession() {
	(await cookies()).delete(authConfig.sessionCookie);
}
