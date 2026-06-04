CREATE TABLE "runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"agent_node_id" uuid NOT NULL,
	"trigger_node_id" uuid,
	"source" varchar(16) NOT NULL,
	"status" varchar(16) NOT NULL,
	"bull_job_id" varchar,
	"tx_digest" varchar,
	"error_message" text,
	"startedAt" timestamp DEFAULT now() NOT NULL,
	"finishedAt" timestamp
);
--> statement-breakpoint
CREATE INDEX "runs_agent_started_idx" ON "runs" ("agent_node_id","startedAt");--> statement-breakpoint
ALTER TABLE "runs" ADD CONSTRAINT "runs_agent_node_id_agency_nodes_id_fkey" FOREIGN KEY ("agent_node_id") REFERENCES "agency_nodes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "runs" ADD CONSTRAINT "runs_trigger_node_id_agency_nodes_id_fkey" FOREIGN KEY ("trigger_node_id") REFERENCES "agency_nodes"("id") ON DELETE SET NULL;