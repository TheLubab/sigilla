CREATE TABLE "agency_nodes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"agency_id" varchar NOT NULL,
	"kind" varchar NOT NULL,
	"label" varchar NOT NULL,
	"config" jsonb NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "nodes_agency_idx" ON "agency_nodes" ("agency_id");--> statement-breakpoint
ALTER TABLE "agency_nodes" ADD CONSTRAINT "agency_nodes_agency_id_indexed_agencies_id_fkey" FOREIGN KEY ("agency_id") REFERENCES "indexed_agencies"("id") ON DELETE CASCADE;