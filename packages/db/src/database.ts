import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from "./schema";
import { relations } from "./relations";
import { Pool } from "pg";

export function createDb(config: string | { connectionString: string; max?: number }) {
	const pool = new Pool(typeof config === "string" ? { connectionString: config } : config);
	return drizzle({ client: pool, schema, relations });
}
export type Db = ReturnType<typeof createDb>;
export { schema, relations };
