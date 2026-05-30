CREATE TABLE "indexed_agencies" (
	"id" varchar PRIMARY KEY,
	"cap_owner_address" varchar NOT NULL,
	"balances" jsonb,
	"objects" jsonb,
	"last_checkpoint" bigint NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "indexed_permit_caps" (
	"cap_id" varchar PRIMARY KEY,
	"permit_id" varchar NOT NULL,
	"is_revoked" boolean DEFAULT false NOT NULL,
	"last_checkpoint" bigint NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp
);
--> statement-breakpoint
CREATE TABLE "indexed_permits" (
	"id" varchar PRIMARY KEY,
	"agency_id" varchar NOT NULL,
	"policies" jsonb,
	"expires_at_ms" bigint DEFAULT 0 NOT NULL,
	"last_checkpoint" bigint NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "indexed_permits_uses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"agency_id" varchar NOT NULL,
	"permit_id" varchar NOT NULL,
	"cap_id" varchar,
	"tx_digest" varchar NOT NULL,
	"event_index" integer NOT NULL,
	"event_type" varchar NOT NULL,
	"sender" varchar NOT NULL,
	"data" jsonb NOT NULL,
	"checkpoint" bigint NOT NULL,
	"timestamp_ms" bigint NOT NULL
);
--> statement-breakpoint
ALTER TABLE "agency_canvases" DROP CONSTRAINT "agency_canvases_agency_id_agencies_id_fkey";--> statement-breakpoint
DROP TABLE "agencies";--> statement-breakpoint
CREATE INDEX "permit_idx" ON "indexed_permit_caps" ("permit_id");--> statement-breakpoint
CREATE UNIQUE INDEX "unique_tx_event" ON "indexed_permits_uses" ("tx_digest","event_index");--> statement-breakpoint
CREATE INDEX "uses_agency_idx" ON "indexed_permits_uses" ("agency_id");--> statement-breakpoint
CREATE INDEX "uses_permit_idx" ON "indexed_permits_uses" ("permit_id");--> statement-breakpoint
ALTER TABLE "agency_canvases" ADD CONSTRAINT "agency_canvases_agency_id_indexed_agencies_id_fkey" FOREIGN KEY ("agency_id") REFERENCES "indexed_agencies"("id");--> statement-breakpoint
ALTER TABLE "indexed_agencies" ADD CONSTRAINT "indexed_agencies_cap_owner_address_users_sui_address_fkey" FOREIGN KEY ("cap_owner_address") REFERENCES "users"("sui_address");--> statement-breakpoint
ALTER TABLE "indexed_permit_caps" ADD CONSTRAINT "indexed_permit_caps_permit_id_indexed_permits_id_fkey" FOREIGN KEY ("permit_id") REFERENCES "indexed_permits"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "indexed_permits" ADD CONSTRAINT "indexed_permits_agency_id_indexed_agencies_id_fkey" FOREIGN KEY ("agency_id") REFERENCES "indexed_agencies"("id");--> statement-breakpoint
ALTER TABLE "indexed_permits_uses" ADD CONSTRAINT "indexed_permits_uses_agency_id_indexed_agencies_id_fkey" FOREIGN KEY ("agency_id") REFERENCES "indexed_agencies"("id");--> statement-breakpoint
ALTER TABLE "indexed_permits_uses" ADD CONSTRAINT "indexed_permits_uses_permit_id_indexed_permits_id_fkey" FOREIGN KEY ("permit_id") REFERENCES "indexed_permits"("id");