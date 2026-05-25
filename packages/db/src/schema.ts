import { jsonb, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
	id: uuid("id").primaryKey().defaultRandom(),
	suiAddress: varchar("sui_address").notNull().unique(),
	displayName: varchar("display_name"),
	createdAt: timestamp().notNull().defaultNow(),
});

export const agencies = pgTable("agencies", {
	suiId: varchar("id").primaryKey(),
	ownerAddress: varchar("owner_address").notNull(),
	lastSeenAt: timestamp().notNull().defaultNow(),
});

export const agencyCanvases = pgTable("agency_canvases", {
	id: uuid("id").primaryKey().defaultRandom(),
	userId: uuid("user_id")
		.references(() => users.id, { onDelete: "cascade" })
		.notNull(),
	name: varchar("name").notNull(),

	graph: jsonb("graph").$type<{
		nodes: any[],
		edges: any[],
	}>().notNull(),

	agencyId: varchar("agency_id")
		.references(() => agencies.suiId, { onDelete: "no action" }).unique(),

	createdAt: timestamp().notNull().defaultNow(),
	updatedAt: timestamp(),
});
