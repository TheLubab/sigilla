import { createDb, type Db } from "@sigil/db";
import { env } from "./env";


// Avoid multiple init in dev servers
const globalForDb = globalThis as unknown as { __db?: Db };

export const db: Db = globalForDb.__db ?? createDb({
	connectionString: env.DATABASE_URL,
	max: 1,
});

if (process.env.NODE_ENV !== "production") globalForDb.__db = db;
