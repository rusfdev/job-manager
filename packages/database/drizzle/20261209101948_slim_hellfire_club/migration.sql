CREATE TABLE "feeds" (
	"id" uuid PRIMARY KEY,
	"owner_id" uuid NOT NULL,
	"source_key" text NOT NULL,
	"keywords" text[] NOT NULL,
	"exclude_keywords" text[] DEFAULT '{}'::text[] NOT NULL,
	"settings_hash" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"version" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "feeds_owner_id_source_key_settings_hash_unique" UNIQUE("owner_id","source_key","settings_hash")
);
--> statement-breakpoint
CREATE INDEX "feeds_owner_id_created_at_idx" ON "feeds" ("owner_id","created_at");--> statement-breakpoint
ALTER TABLE "feeds" ADD CONSTRAINT "feeds_owner_id_users_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE;