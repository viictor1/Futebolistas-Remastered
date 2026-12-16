ALTER TABLE "sections" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "sections" CASCADE;--> statement-breakpoint
DROP INDEX "articles_section_idx";--> statement-breakpoint
ALTER TABLE "articles" DROP COLUMN "section_id";