import { relations } from "drizzle-orm";
import { jsonb, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
	id: uuid("id").primaryKey().defaultRandom(),
	suiAddress: varchar("sui_address").notNull(),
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
	graph: jsonb("graph").notNull(),

	agencyId: uuid("agency_id")
		.references(() => agencies.suiId, { onDelete: "no action" }),

	createdAt: timestamp().notNull().defaultNow(),
	updatedAt: timestamp(),
});

export const usersRelations = relations(users, ({ many }) => ({
	agencyCanvases: many(agencyCanvases),
}));

export const postsRelations = relations(agencyCanvases, ({ one }) => ({
	user: one(users, {
		fields: [agencyCanvases.userId],
		references: [users.id],
	}),
}));

