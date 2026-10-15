/*
  Warnings:

  - Made the column `slug` on table `chapter` required. This step will fail if there are existing NULL values in that column.
  - Changed the type of `number` on the `chapter` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterTable
ALTER TABLE "chapter" ALTER COLUMN "slug" SET NOT NULL,
DROP COLUMN "number",
ADD COLUMN     "number" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "page" ALTER COLUMN "slug" SET DATA TYPE TEXT;

-- CreateIndex
CREATE INDEX "indx_chapter_number" ON "chapter"("number");

-- CreateIndex
CREATE INDEX "idx_chapter_manga_number" ON "chapter"("manga_id", "number" ASC);
