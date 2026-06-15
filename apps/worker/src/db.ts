import { createDb, type Db } from "@sigil/db";
import { env } from "./env";

type PoolLike = {
	connect: () => Promise<{
		query: <T>(text: string, params?: unknown[]) => Promise<{ rows: T[] }>;
		release: () => void;
	}>;
};

const globalForDb = globalThis as unknown as { __workerDb?: Db };

export const db: Db = globalForDb.__workerDb ?? createDb({
	connectionString: env.DATABASE_URL,
	max: 4,
});

globalForDb.__workerDb = db;

// drizzle exposes the underlying client (a `pg.Pool`) at `$client`. We need
// it to acquire a dedicated connection for the per-agent advisory lock.
export const pool = db.$client as unknown as PoolLike;
