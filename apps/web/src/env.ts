import { createEnv } from "@t3-oss/env-nextjs";
import * as z from "zod";

export const env = createEnv({
	server: {
		DATABASE_URL: z.url(),
		AUTH_SECRET: z.string().min(32),
	},
	client: {
		NEXT_PUBLIC_ENV: z.enum(["production", "development", "test"]),
		NEXT_PUBLIC_NETWORK: z.enum(["mainnet", "testnet"]).default("testnet"),
	},
	experimental__runtimeEnv: {
		NEXT_PUBLIC_ENV: process.env.NODE_ENV,
		NEXT_PUBLIC_NETWORK: process.env.NEXT_PUBLIC_NETWORK,
	}
});
