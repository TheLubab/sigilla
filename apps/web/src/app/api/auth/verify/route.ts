import { NextRequest, NextResponse } from "next/server";
import { SignJWT, jwtVerify } from "jose";
import { verifyPersonalMessageSignature } from "@mysten/sui/verify";
import { db, users } from "@sigil/db";
import { env } from "@/env";
import { AUTH_MESSAGE } from "@/config";

const secret = new TextEncoder().encode(env.AUTH_SECRET);

export async function POST(req: NextRequest) {
	try {
		const { suiAddress, signature } = await req.json();
		if (!suiAddress || !signature) {
			return NextResponse.json({ error: "Missing fields" }, { status: 400 });
		}

		// 1. recover + validate the nonce from the cookie
		const nonceToken = req.cookies.get("auth_nonce")?.value;
		if (!nonceToken) {
			return NextResponse.json({ error: "Nonce missing or expired" }, { status: 401 });
		}
		const { payload } = await jwtVerify(nonceToken, secret);
		if (payload.suiAddress !== suiAddress) {
			return NextResponse.json({ error: "Address mismatch" }, { status: 401 });
		}

		// 2. rebuild the exact message the client signed
		const message = new TextEncoder().encode(
			AUTH_MESSAGE(suiAddress, String(payload.nonce))
		);

		// 3. verify signature -> recover address, never trust the claimed one
		const publicKey = await verifyPersonalMessageSignature(message, signature);
		if (publicKey.toSuiAddress() !== suiAddress) {
			return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
		}

		// 4. upsert user (one query handles login + signup)
		const [user] = await db
			.insert(users)
			.values({ suiAddress })
			.onConflictDoUpdate({
				target: users.suiAddress,
				set: { suiAddress },
			})
			.returning();

		// 5. issue session token
		const session = await new SignJWT({ sub: user!.id, suiAddress })
			.setProtectedHeader({ alg: "HS256" })
			.setExpirationTime("7d")
			.sign(secret);

		const res = NextResponse.json({ user });
		res.cookies.set("session", session, {
			httpOnly: true,
			secure: process.env.NODE_ENV === "production",
			sameSite: "strict",
			maxAge: 60 * 60 * 24 * 7,
			path: "/",
		});
		res.cookies.delete("auth_nonce");
		return res;
	} catch {
		return NextResponse.json({ error: "Verification failed" }, { status: 401 });
	}
}
