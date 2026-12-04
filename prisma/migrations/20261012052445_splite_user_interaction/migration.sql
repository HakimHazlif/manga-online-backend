/*
  Warnings:

  - You are about to drop the `bookmarks` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `favorites` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "bookmarks" DROP CONSTRAINT "fk_chapterId_chapter_bookmark";

-- DropForeignKey
ALTER TABLE "bookmarks" DROP CONSTRAINT "fk_mangaId_manga_bookmark";

-- DropForeignKey
ALTER TABLE "bookmarks" DROP CONSTRAINT "fk_userId_user_bookmark";

-- DropForeignKey
ALTER TABLE "favorites" DROP CONSTRAINT "fk_chapterId_chapter_favorite";

-- DropForeignKey
ALTER TABLE "favorites" DROP CONSTRAINT "fk_mangaId_manga_favorite";

-- DropForeignKey
ALTER TABLE "favorites" DROP CONSTRAINT "fk_userId_user_favorite";

-- DropTable
DROP TABLE "bookmarks";

-- DropTable
DROP TABLE "favorites";

-- CreateTable
CREATE TABLE "chapter_bookmarks" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "chapter_id" TEXT NOT NULL,
    "status" "BookmarkStatus" NOT NULL DEFAULT 'on_hold',
    "created_at" TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(0) NOT NULL,

    CONSTRAINT "chapter_bookmarks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chapter_favorite" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "chapter_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(0) NOT NULL,

    CONSTRAINT "chapter_favorite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "manga_bookmarks" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "manga_id" TEXT NOT NULL,
    "status" "BookmarkStatus" NOT NULL DEFAULT 'on_hold',
    "created_at" TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(0) NOT NULL,

    CONSTRAINT "manga_bookmarks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "manga_favorite" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "manga_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(0) NOT NULL,

    CONSTRAINT "manga_favorite_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_chapter_unique" ON "chapter_bookmarks"("user_id", "chapter_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_manga_unique" ON "manga_bookmarks"("user_id", "manga_id");

-- AddForeignKey
ALTER TABLE "chapter_bookmarks" ADD CONSTRAINT "fk_userId_user_bookmark" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chapter_bookmarks" ADD CONSTRAINT "fk_chapterId_chapter_bookmark" FOREIGN KEY ("chapter_id") REFERENCES "chapter"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chapter_favorite" ADD CONSTRAINT "fk_userId_user_favorite" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chapter_favorite" ADD CONSTRAINT "fk_chapterId_chapter_favorite" FOREIGN KEY ("chapter_id") REFERENCES "chapter"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "manga_bookmarks" ADD CONSTRAINT "fk_userId_user_bookmark" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "manga_bookmarks" ADD CONSTRAINT "fk_mangaId_manga_bookmark" FOREIGN KEY ("manga_id") REFERENCES "manga"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "manga_favorite" ADD CONSTRAINT "fk_userId_user_favorite" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "manga_favorite" ADD CONSTRAINT "fk_mangaId_manga_favorite" FOREIGN KEY ("manga_id") REFERENCES "manga"("id") ON DELETE CASCADE ON UPDATE CASCADE;
