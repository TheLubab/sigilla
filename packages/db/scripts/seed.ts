import { config } from "dotenv";
import { createDb } from "@sigil/db";
import { users, agencies, agencyCanvases } from "@/schema";

config({ path: ["../../.env", "./.env"] });

const db = createDb(process.env.DATABASE_URL!);

const DEV_ADDRESS =
	"0x4c92f39ef065a1e010a199428f602ab0103e1c6190502a65c73666b932721a0a";
const DEV_AGENCY_ID = "0xagency000000000000000000000000000000000000000000000000000000";

async function main() {
	// 1. User
	const [user] = await db
		.insert(users)
		.values({
			suiAddress: DEV_ADDRESS,
			displayName: "Dev User",
		})
		.onConflictDoUpdate({
			target: users.suiAddress,
			set: { displayName: "Dev User" },
		})
		.returning();

	// 2. Agency
	await db
		.insert(agencies)
		.values({
			suiId: DEV_AGENCY_ID,
			ownerAddress: DEV_ADDRESS,
		})
		.onConflictDoNothing();

	// 3. Canvas (linked to user + agency)
	await db
		.insert(agencyCanvases)
		.values({
			userId: user!.id,
			name: "Untitled Canvas",
			graph: { nodes: [], edges: [] },
			agencyId: DEV_AGENCY_ID,
		})
		.onConflictDoNothing();

	console.log("✅ seeded");
	process.exit(0);
}

main().catch((e) => {
	console.error(e);
	process.exit(1);
});
