import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { authConfig } from "./config";

export type SessionClaims = { sub: string; suiAddress: string };

export async function signSession(claims: SessionClaims) {
	return new SignJWT(claims)
		.setProtectedHeader({ alg: "HS256" })
		.setExpirationTime(authConfig.sessionTtl)
		.sign(authConfig.secret);
}

export async function signNonce(suiAddress: string, nonce: string) {
	return new SignJWT({ suiAddress, nonce })
		.setProtectedHeader({ alg: "HS256" })
		.setExpirationTime(authConfig.nonceTtl)
		.sign(authConfig.secret);
}

/** Returns claims or null, never throws. */
export async function verifyToken<T extends JWTPayload>(
	token: string | undefined,
): Promise<T | null> {
	if (!token) return null;
	try {
		const { payload } = await jwtVerify(token, authConfig.secret);
		return payload as T;
	} catch {
		return null;
	}
}
