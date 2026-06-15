import { env } from "./env";

// Decoded once at module load. The 64-char hex string was already validated
// by the env schema, so Buffer.from will produce exactly 32 bytes.
export const masterKey: Uint8Array = new Uint8Array(
	Buffer.from(env.CUSTODY_MASTER_KEY, "hex"),
);
