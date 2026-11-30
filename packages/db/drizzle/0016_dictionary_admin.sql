ALTER TABLE "breed" ADD COLUMN "sort_order" smallint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "breed" ADD COLUMN "active" boolean DEFAULT true NOT NULL;