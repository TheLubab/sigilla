import { env } from "@/env";

export const authConfig = {
	secret: new TextEncoder().encode(env.AUTH_SECRET),
	sessionCookie: "session",
	nonceCookie: "auth_nonce",
	sessionTtl: "7d",
	nonceTtl: "5m",
	buildMessage: (suiAddress: string, nonce: string) =>
		`Sign in to Sigil\nAddress: ${suiAddress}\nNonce: ${nonce}`,
} as const;
