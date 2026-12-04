/*
  Warnings:

  - You are about to drop the `CategoryManga` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "CategoryManga" DROP CONSTRAINT "fk_categoryId_category_categoryManga";

-- DropForeignKey
ALTER TABLE "CategoryManga" DROP CONSTRAINT "fk_mangaId_manga_categoryManga";

-- DropTable
DROP TABLE "CategoryManga";

-- CreateTable
CREATE TABLE "category_manga" (
    "manga_id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,

    CONSTRAINT "category_manga_pkey" PRIMARY KEY ("manga_id","category_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "unique_manga_category" ON "category_manga"("manga_id", "category_id");

-- AddForeignKey
ALTER TABLE "category_manga" ADD CONSTRAINT "fk_mangaId_manga_categoryManga" FOREIGN KEY ("manga_id") REFERENCES "manga"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "category_manga" ADD CONSTRAINT "fk_categoryId_category_categoryManga" FOREIGN KEY ("category_id") REFERENCES "category"("id") ON DELETE CASCADE ON UPDATE CASCADE;
