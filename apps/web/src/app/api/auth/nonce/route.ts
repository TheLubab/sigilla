import { NextRequest, NextResponse } from "next/server";
import { SignJWT } from "jose";
import crypto from "crypto";
import { env } from "@/env";

const secret = new TextEncoder().encode(env.AUTH_SECRET);

export async function POST(req: NextRequest) {
	const { suiAddress } = await req.json();
	if (!suiAddress) {
		return NextResponse.json({ error: "Missing suiAddress" }, { status: 400 });
	}

	const nonce = crypto.randomUUID();

	// sign a short-lived token binding nonce <-> address
	const nonceToken = await new SignJWT({ suiAddress, nonce })
		.setProtectedHeader({ alg: "HS256" })
		.setExpirationTime("5m")
		.sign(secret);

	const res = NextResponse.json({ nonce });
	res.cookies.set("auth_nonce", nonceToken, {
		httpOnly: true,
		secure: env.NEXT_PUBLIC_ENV === "production",
		sameSite: "strict",
		maxAge: 300,
		path: "/",
	});
	return res;
}
