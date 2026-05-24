import { env } from "@/env";
import { createDb, type Db } from "@sigil/db";


// Avoid multiple init in dev servers
const globalForDb = globalThis as unknown as { __db?: Db };

export const db: Db = globalForDb.__db ?? createDb({
	connectionString: env.DATABASE_URL,
	max: 3,
});

if (env.NEXT_PUBLIC_ENV !== "production") globalForDb.__db = db;
