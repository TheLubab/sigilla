CREATE TABLE "agent_wallets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"agent_node_id" uuid,
	"sui_address" varchar NOT NULL UNIQUE,
	"encrypted_private_key" text NOT NULL,
	"key_scheme" varchar(16) DEFAULT 'ed25519' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "agent_wallets" ADD CONSTRAINT "agent_wallets_agent_node_id_agency_nodes_id_fkey" FOREIGN KEY ("agent_node_id") REFERENCES "agency_nodes"("id") ON DELETE CASCADE;