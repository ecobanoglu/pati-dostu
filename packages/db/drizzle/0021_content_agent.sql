ALTER TABLE "post" ADD COLUMN "cover_credit" jsonb;--> statement-breakpoint
ALTER TABLE "post" ADD COLUMN "from_agent" boolean DEFAULT false NOT NULL;