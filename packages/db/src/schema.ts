import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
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

  // User-facing name, set off-chain (not on-chain). Nullable; the UI falls back
  // to a truncated id when absent. The indexer never writes this column, so it
  // survives re-indexing.
  name: varchar("name"),

  agencyId: varchar("agency_id")
    .references(() => indexedAgencies.suiId, { onDelete: "no action" })
    .notNull(),

  policies: jsonb("policies").$type<PermitPolicies>().default({}),

  expiresAtMs: bigint("expires_at_ms", { mode: "bigint" })
    .notNull()
    .default(0n),

  lastCheckpoint: bigint("last_checkpoint", { mode: "bigint" }).notNull(),
  createdAt: timestamp().notNull().defaultNow(),
});

export const indexedPermitCaps = pgTable(
  "indexed_permit_caps",
  {
    capId: varchar("cap_id").primaryKey(),

    permitId: varchar("permit_id")
      .references(() => indexedPermits.suiId, { onDelete: "cascade" })
      .notNull(),

    isRevoked: boolean("is_revoked").notNull().default(false),

    lastCheckpoint: bigint("last_checkpoint", { mode: "bigint" }).notNull(),
    createdAt: timestamp().notNull().defaultNow(),
    updatedAt: timestamp(),
  },
  (table) => [index("permit_idx").on(table.permitId)],
);

export const indexedPermitsUses = pgTable(
  "indexed_permits_uses",
  {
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
  },
  (table) => [
    uniqueIndex("unique_tx_event").on(table.txDigest, table.eventIndex),
    index("uses_agency_idx").on(table.agencyId),
    index("uses_permit_idx").on(table.permitId),
  ],
);

// ─── Agency off-chain nodes ───────────────────────────────────────────────────

export type AgencyNodeKind =
  | "llm-agent"
  | "strategy-agent"
  | "mcp-server"
  | "cron"
  | "manual"
  | "oracle"
  | "webhook";

// LLM model metadata lives in the dependency-free `./models` module so client
// components can import it without dragging in `database.ts`/`pg`. Re-exported
// here for server-side consumers that import from the package index.
export { LLM_MODELS, type LlmModelId } from "./models";
import type { LlmModelId } from "./models";

export interface LlmAgentNodeConfig {
  model: LlmModelId;
  systemPrompt: string;
  hotWalletAddress?: string;
  permitId?: string;
  capIssued?: boolean;
  permitCapId?: string;
}

export interface StrategyAgentNodeConfig {
  strategy: "dca" | "grid-maker" | "rebalance";
  hotWalletAddress?: string;
  permitId?: string;
  capIssued?: boolean;
  permitCapId?: string;
  dca: { pair: string; perTickAmount: number };
  grid: { pair: string; gridCount: number; stepPercent: number };
  rebalance: {
    weights: { coin: string; pct: number }[];
    driftThresholdPct: number;
  };
}

export interface McpServerNodeConfig {
  endpoint?: string;
  hotWalletAddress?: string;
  permitId?: string;
  capIssued?: boolean;
  permitCapId?: string;
}

export interface CronNodeConfig {
  every: number;
  unit: "minute" | "hour" | "day";
  agentNodeId?: string;
}

export interface ManualNodeConfig {
  lastFiredAt?: number;
  agentNodeId?: string;
}

export interface OracleNodeConfig {
  pair: "SUI/USD" | "DEEP/USD" | "BTC/USD" | "ETH/USD";
  comparator: "above" | "below" | "crosses";
  threshold: number;
  agentNodeId?: string;
}

export interface WebhookNodeConfig {
  endpoint?: string;
  agentNodeId?: string;
}

export type AgencyNodeConfig =
  | LlmAgentNodeConfig
  | StrategyAgentNodeConfig
  | McpServerNodeConfig
  | CronNodeConfig
  | ManualNodeConfig
  | OracleNodeConfig
  | WebhookNodeConfig;

// An agent is "active" once its PermitCap has been issued and not revoked.
// Revocation (deactivateAgentNode) clears both fields, so this is the single
// off-chain source of truth for "should a trigger / the worker run this agent".
export function isAgentActive(config: AgencyNodeConfig | null | undefined): boolean {
  const c = config as
    | { capIssued?: boolean; permitCapId?: string }
    | null
    | undefined;
  return c?.capIssued === true && !!c?.permitCapId;
}

export const agencyNodes = pgTable(
  "agency_nodes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: varchar("agency_id")
      .references(() => indexedAgencies.suiId, { onDelete: "cascade" })
      .notNull(),
    kind: varchar("kind").$type<AgencyNodeKind>().notNull(),
    label: varchar("label").notNull(),
    config: jsonb("config").$type<AgencyNodeConfig>().notNull(),
    createdAt: timestamp().notNull().defaultNow(),
  },
  (table) => [index("nodes_agency_idx").on(table.agencyId)],
);

// ─── Agent hot wallets ────────────────────────────────────────────────────────

export const agentWallets = pgTable("agent_wallets", {
  id: uuid("id").primaryKey().defaultRandom(),
  agentNodeId: uuid("agent_node_id").references(() => agencyNodes.id, {
    onDelete: "cascade",
  }),
  suiAddress: varchar("sui_address").notNull().unique(),
  // "{iv_hex}:{ciphertext_hex}:{authTag_hex}" — AES-256-GCM, encrypted with CUSTODY_MASTER_KEY
  encryptedPrivateKey: text("encrypted_private_key").notNull(),
  keyScheme: varchar("key_scheme", { length: 16 }).notNull().default("ed25519"),
  createdAt: timestamp().notNull().defaultNow(),
});

// ─── Run history ──────────────────────────────────────────────────────────────

export type RunStatus = "running" | "completed" | "failed";

export const runs = pgTable(
  "runs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agentNodeId: uuid("agent_node_id")
      .references(() => agencyNodes.id, { onDelete: "cascade" })
      .notNull(),
    triggerNodeId: uuid("trigger_node_id").references(() => agencyNodes.id, {
      onDelete: "set null",
    }),
    source: varchar("source", { length: 16 }).notNull(),
    status: varchar("status", { length: 16 }).$type<RunStatus>().notNull(),
    bullJobId: varchar("bull_job_id"),
    txDigest: varchar("tx_digest"),
    errorMessage: text("error_message"),
    // Human-readable one-liner of what the agent did this tick: the model's
    // decision/reasoning, the action taken, or why it held. Surfaced in the
    // web Activity panel so the user sees every tick, not just on-chain ones.
    summary: text("summary"),
    startedAt: timestamp().notNull().defaultNow(),
    finishedAt: timestamp(),
  },
  (table) => [
    index("runs_agent_started_idx").on(table.agentNodeId, table.startedAt),
  ],
);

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
    coins: Record<
      string,
      {
        perTxMax: string;
        windows: Window[];
      }
    >;
  };
  deepbookSwap?: {
    pools: Record<string, { maxInPerTx: string }>;
    coinBudgets: Record<
      string,
      {
        perTxMax: string;
        windows: Window[];
      }
    >;
    maxDeepFeePerTx?: string;
  };
  deepbookOrders?: {
    pools: Record<
      string,
      {
        maxOrderQuantity: string;
        priceMin: string;
        priceMax: string;
        allowedSides: number;
        requirePostOnly: boolean;
        requirePayWithDeep: boolean;
      }
    >;
    maxOpenOrders?: string;
  };
};
