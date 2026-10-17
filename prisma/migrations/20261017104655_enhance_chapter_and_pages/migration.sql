/*
  Warnings:

  - A unique constraint covering the columns `[chapter_id,slug]` on the table `page` will be added. If there are existing duplicate values, this will fail.
  - Made the column `slug` on table `chapter` required. This step will fail if there are existing NULL values in that column.
  - Changed the type of `number` on the `chapter` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- DropIndex
DROP INDEX "indx_page_slug";

-- AlterTable
ALTER TABLE "chapter" ALTER COLUMN "slug" SET NOT NULL,
DROP COLUMN "number",
ADD COLUMN     "number" DOUBLE PRECISION NOT NULL;

-- CreateIndex
CREATE INDEX "indx_chapter_number" ON "chapter"("number");

-- CreateIndex
CREATE INDEX "idx_chapter_manga_number" ON "chapter"("manga_id", "number" ASC);

-- CreateIndex
CREATE INDEX "idx_chapter_name_trgm" ON "chapter" USING GIN ("name" gin_trgm_ops);

-- CreateIndex
CREATE UNIQUE INDEX "unique_page_chapter_slug" ON "page"("chapter_id", "slug");
