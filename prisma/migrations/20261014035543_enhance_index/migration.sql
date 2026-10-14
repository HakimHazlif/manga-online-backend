-- CreateIndex
CREATE INDEX "indx_author_name" ON "author"("name");

-- CreateIndex
CREATE INDEX "indx_chapter_number" ON "chapter"("number");

-- CreateIndex
CREATE INDEX "idx_chapter_manga_number" ON "chapter"("manga_id", "number" ASC);

-- CreateIndex
CREATE INDEX "indx_page_slug" ON "page"("slug");
