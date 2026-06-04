import { config } from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { createEnv } from "@t3-oss/env-core";
import * as z from "zod";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../.env");

config({ path: [root, path.resolve(process.cwd(), ".env")] });

export const env = createEnv({
	server: {
		DATABASE_URL: z.url(),
		PORT: z.coerce.number().min(2000).max(50000).default(4000),
		NETWORK: z.enum(["mainnet", "testnet"]).default("testnet"),
	},
	runtimeEnvStrict: {
		DATABASE_URL: process.env.DATABASE_URL,
		NETWORK: process.env.INDEXER_NETWORK,
		PORT: process.env.INDEXER_PORT,
	}
});
