CREATE TABLE "indexer_state" (
	"key" varchar PRIMARY KEY,
	"checkpoint" bigint NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
