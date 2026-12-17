ALTER TABLE "feeds" ADD COLUMN "next_collection_at" timestamp with time zone NOT NULL;--> statement-breakpoint
CREATE INDEX "feeds_next_collection_at_idx" ON "feeds" ("next_collection_at");