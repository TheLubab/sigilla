import { config } from "dotenv";

import { createDb } from "@sigil/db";
import { users } from "@/schema";

config({ path: ["../../.env", "./.env"] });
const db = createDb(process.env.DATABASE_URL!);

async function main() {
	await db.insert(users).values({
		suiAddress: "0xdev00000000000000000000000000000000000000000000000000000000",
		displayName: "Dev User",
	}).onConflictDoNothing();
	console.log("✅ seeded");
	process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
