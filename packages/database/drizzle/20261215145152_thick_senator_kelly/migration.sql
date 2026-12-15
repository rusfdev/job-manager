ALTER TABLE "feeds" ADD COLUMN "interval" integer NOT NULL;--> statement-breakpoint
ALTER TABLE "feeds" ADD COLUMN "last_collected_at" timestamp with time zone;