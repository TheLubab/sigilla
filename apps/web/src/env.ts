import { config } from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { createEnv } from "@t3-oss/env-nextjs";
import * as z from "zod";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../.env");

config({ path: [root, path.resolve(process.cwd(), ".env")] });

export const env = createEnv({
	server: {
		DATABASE_URL: z.url(),
		AUTH_SECRET: z.string().min(32),
	},
	client: {
		NEXT_PUBLIC_ENV: z.enum(["production", "development", "test"]),
		// NEXT_PUBLIC_PUBLISHABLE_KEY: z.string().min(1),
	},
	// If you're using Next.js < 13.4.4, you'll need to specify the runtimeEnv manually
	runtimeEnv: {
		DATABASE_URL: process.env.DATABASE_URL,
		AUTH_SECRET: process.env.AUTH_SECRET,
		NEXT_PUBLIC_ENV: process.env.NODE_ENV,
	},
	// For Next.js >= 13.4.4, you only need to destructure client variables:
	// experimental__runtimeEnv: {
	//   NEXT_PUBLIC_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_PUBLISHABLE_KEY,
	// }
});
