import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from "./schema";
import { relations } from "./relations";

export function createDb(url: string) {
	return drizzle(url, { schema, relations });
}
export type Db = ReturnType<typeof createDb>;
export { schema, relations };
