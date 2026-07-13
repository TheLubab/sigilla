import { config } from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { createEnv } from "@t3-oss/env-core";
import * as z from "zod";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../.env");

config({ path: [root, path.resolve(process.cwd(), ".env")] });

export const env = createEnv({
	server: {
		DATABASE_URL: z.url(),
		REDIS_URL: z.url(),
		CUSTODY_MASTER_KEY: z.string().length(64),
		SUI_NETWORK: z.enum(["testnet", "mainnet"]).default("testnet"),
		WORKER_PORT: z.coerce.number().min(2000).max(50000).default(4100),
		// Optional: only required when an llm-agent actually fires.
		QWEN_API_KEY: z.string().optional(),
		QWEN_BASE_URL: z.url().default("https://dashscope-intl.aliyuncs.com/compatible-mode/v1"),
		// Pyth Hermes endpoint the oracle scheduler reads off-chain prices from.
		PYTH_HERMES_URL: z.url().default("https://hermes.pyth.network"),
	},
	runtimeEnvStrict: {
		DATABASE_URL: process.env.DATABASE_URL,
		REDIS_URL: process.env.REDIS_URL,
		CUSTODY_MASTER_KEY: process.env.CUSTODY_MASTER_KEY,
		SUI_NETWORK: process.env.SUI_NETWORK,
		WORKER_PORT: process.env.WORKER_PORT,
		QWEN_API_KEY: process.env.QWEN_API_KEY,
		QWEN_BASE_URL: process.env.QWEN_BASE_URL,
		PYTH_HERMES_URL: process.env.PYTH_HERMES_URL,
	},
});
