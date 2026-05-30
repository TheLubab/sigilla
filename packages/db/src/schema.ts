import {
	bigint, boolean, index, integer, jsonb, pgTable, timestamp,
	uniqueIndex, uuid, varchar,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
	id: uuid("id").primaryKey().defaultRandom(),
	suiAddress: varchar("sui_address").notNull().unique(),
	displayName: varchar("display_name"),
	createdAt: timestamp().notNull().defaultNow(),
});

// `agencyCanvases` removed in the WYSIWYG rewrite. Agencies are addressed
// by on-chain id; node positions live in localStorage.

export const indexerState = pgTable("indexer_state", {
	key: varchar("key").primaryKey(),
	checkpoint: bigint("checkpoint", { mode: "bigint" }).notNull(),
	updatedAt: timestamp().notNull().defaultNow(),
});


export const indexedAgencies = pgTable("indexed_agencies", {
	suiId: varchar("id").primaryKey(),

	name: varchar("name").default("My Agency"),

	capOwnerAddress: varchar("cap_owner_address")
		.references(() => users.suiAddress, { onDelete: "no action" })
		.notNull(),

	// AgencyOwnerCap object id, captured from the AgencyCreated event. Required
	// by every owner-only op (new permit, set policy, revoke). Nullable for
	// rows indexed before this column landed; new rows always populate it.
	ownerCapId: varchar("owner_cap_id"),

	balances: jsonb("balances").$type<AgencyBalances>().default({}),
	objects: jsonb("objects").$type<AgencyObjects>().default({}),

	lastCheckpoint: bigint("last_checkpoint", { mode: "bigint" }).notNull(),
	createdAt: timestamp().notNull().defaultNow(),
});


export const indexedPermits = pgTable("indexed_permits", {
	suiId: varchar("id").primaryKey(),

	agencyId: varchar("agency_id")
		.references(() => indexedAgencies.suiId, { onDelete: "no action" })
		.notNull(),

	policies: jsonb("policies").$type<PermitPolicies>().default({}),

	expiresAtMs: bigint("expires_at_ms", { mode: "bigint" }).notNull().default(0n),

	lastCheckpoint: bigint("last_checkpoint", { mode: "bigint" }).notNull(),
	createdAt: timestamp().notNull().defaultNow(),
});

export const indexedPermitCaps = pgTable("indexed_permit_caps", {
	capId: varchar("cap_id").primaryKey(),

	permitId: varchar("permit_id")
		.references(() => indexedPermits.suiId, { onDelete: "cascade" })
		.notNull(),

	isRevoked: boolean("is_revoked").notNull().default(false),

	lastCheckpoint: bigint("last_checkpoint", { mode: "bigint" }).notNull(),
	createdAt: timestamp().notNull().defaultNow(),
	updatedAt: timestamp(),
}, (table) => [
	index("permit_idx").on(table.permitId),
]);

export const indexedPermitsUses = pgTable("indexed_permits_uses", {
	id: uuid("id").primaryKey().defaultRandom(),

	agencyId: varchar("agency_id")
		.references(() => indexedAgencies.suiId, { onDelete: "no action" })
		.notNull(),
	permitId: varchar("permit_id")
		.references(() => indexedPermits.suiId, { onDelete: "no action" })
		.notNull(),
	capId: varchar("cap_id"),

	txDigest: varchar("tx_digest").notNull(),
	eventIndex: integer("event_index").notNull(),
	eventType: varchar("event_type").notNull(),
	sender: varchar("sender").notNull(),

	data: jsonb("data").$type<EventDataPayload>().notNull(),

	checkpoint: bigint("checkpoint", { mode: "bigint" }).notNull(),
	timestampMs: bigint("timestamp_ms", { mode: "bigint" }).notNull(),
}, (table) => [
	uniqueIndex("unique_tx_event").on(table.txDigest, table.eventIndex),
	index("uses_agency_idx").on(table.agencyId),
	index("uses_permit_idx").on(table.permitId),
]);




/// Type helpers

/**
 * Balances are keyed by Coin `TypeName` (e.g., "0x2::sui::SUI") 
 * and store the amount as a stringified u64 to prevent JS precision loss.
 */
export type AgencyBalances = Record<string, string>;

/**
 * Objects are keyed by `object_id` (e.g., "0x123...abc")
 * and store the `TypeName` of the object (e.g., "0x...::kiosk::Kiosk").
 */
export type AgencyObjects = Record<string, string>;

/**
 * Event data payload for `indexedPermitsUses`.
 * Values can be strings, booleans, or stringified arrays of u64s.
 */
export type EventDataPayload = Record<string, unknown>;

/**
 * Based on your BCS Structs (CoinPolicy, PoolPolicy, CoinBudget).
 */
export type Window = {
	max: string; // u64 string
	resetMs: string; // u64 string
};

export type PermitPolicies = {
	coinAdapter?: {
		coins: Record<string, {
			perTxMax: string;
			windows: Window[];
		}>;
	};
	deepbookSwap?: {
		pools: Record<string, { maxInPerTx: string }>;
		coinBudgets: Record<string, {
			perTxMax: string;
			windows: Window[];
		}>;
		maxDeepFeePerTx?: string;
	};
};



