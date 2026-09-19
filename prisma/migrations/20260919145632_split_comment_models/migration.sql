-- CreateTable
CREATE TABLE "chapter_comment_image" (
    "id" TEXT NOT NULL,
    "comment_id" TEXT NOT NULL,
    "image_url" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(0) NOT NULL,

    CONSTRAINT "chapter_comment_image_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chapter_comment" (
    "id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "status" "CommentStatus" NOT NULL DEFAULT 'active',
    "user_id" TEXT NOT NULL,
    "parent_id" TEXT,
    "chapter_id" TEXT,
    "created_at" TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(0) NOT NULL,

    CONSTRAINT "chapter_comment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chapter_reaction" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "comment_id" TEXT NOT NULL,
    "reaction_type" "ReactionType" NOT NULL DEFAULT 'like',
    "created_at" TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(0) NOT NULL,

    CONSTRAINT "chapter_reaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "manga_comment_image" (
    "id" TEXT NOT NULL,
    "comment_id" TEXT NOT NULL,
    "image_url" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(0) NOT NULL,

    CONSTRAINT "manga_comment_image_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "manga_comment" (
    "id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "status" "CommentStatus" NOT NULL DEFAULT 'active',
    "user_id" TEXT NOT NULL,
    "parent_id" TEXT,
    "manga_id" TEXT,
    "created_at" TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(0) NOT NULL,

    CONSTRAINT "manga_comment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "manga_reaction" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "comment_id" TEXT NOT NULL,
    "reaction_type" "ReactionType" NOT NULL DEFAULT 'like',
    "created_at" TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(0) NOT NULL,

    CONSTRAINT "manga_reaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "post_comment_image" (
    "id" TEXT NOT NULL,
    "comment_id" TEXT NOT NULL,
    "image_url" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(0) NOT NULL,

    CONSTRAINT "post_comment_image_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "post_comment" (
    "id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "status" "CommentStatus" NOT NULL DEFAULT 'active',
    "user_id" TEXT NOT NULL,
    "parent_id" TEXT,
    "post_id" TEXT,
    "created_at" TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(0) NOT NULL,

    CONSTRAINT "post_comment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "post_reaction" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "comment_id" TEXT NOT NULL,
    "reaction_type" "ReactionType" NOT NULL DEFAULT 'like',
    "created_at" TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(0) NOT NULL,

    CONSTRAINT "post_reaction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "chapter_comment_image_comment_id_idx" ON "chapter_comment_image"("comment_id");

-- CreateIndex
CREATE INDEX "chapter_comment_parent_id_idx" ON "chapter_comment"("parent_id");

-- CreateIndex
CREATE INDEX "chapter_comment_chapter_id_idx" ON "chapter_comment"("chapter_id");

-- CreateIndex
CREATE UNIQUE INDEX "user__chapter_comment_unique" ON "chapter_reaction"("user_id", "comment_id");

-- CreateIndex
CREATE INDEX "manga_comment_parent_id_idx" ON "manga_comment"("parent_id");

-- CreateIndex
CREATE INDEX "manga_comment_manga_id_idx" ON "manga_comment"("manga_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_manga_comment_unique" ON "manga_reaction"("user_id", "comment_id");

-- CreateIndex
CREATE INDEX "post_comment_parent_id_idx" ON "post_comment"("parent_id");

-- CreateIndex
CREATE INDEX "post_comment_post_id_idx" ON "post_comment"("post_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_post_comment_unique" ON "post_reaction"("user_id", "comment_id");

-- AddForeignKey
ALTER TABLE "chapter_comment_image" ADD CONSTRAINT "chapter_comment_image_comment_id_fkey" FOREIGN KEY ("comment_id") REFERENCES "chapter_comment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chapter_comment" ADD CONSTRAINT "chapter_comment_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "chapter_comment" ADD CONSTRAINT "chapter_comment_chapter_id_fkey" FOREIGN KEY ("chapter_id") REFERENCES "chapter"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "chapter_comment" ADD CONSTRAINT "chapter_comment_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "chapter_comment"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "chapter_reaction" ADD CONSTRAINT "chapter_reaction_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "chapter_reaction" ADD CONSTRAINT "chapter_reaction_comment_id_fkey" FOREIGN KEY ("comment_id") REFERENCES "chapter_comment"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "manga_comment_image" ADD CONSTRAINT "manga_comment_image_comment_id_fkey" FOREIGN KEY ("comment_id") REFERENCES "manga_comment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "manga_comment" ADD CONSTRAINT "manga_comment_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "manga_comment" ADD CONSTRAINT "manga_comment_manga_id_fkey" FOREIGN KEY ("manga_id") REFERENCES "manga"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "manga_comment" ADD CONSTRAINT "manga_comment_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "manga_comment"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "manga_reaction" ADD CONSTRAINT "manga_reaction_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "manga_reaction" ADD CONSTRAINT "manga_reaction_comment_id_fkey" FOREIGN KEY ("comment_id") REFERENCES "manga_comment"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "post_comment_image" ADD CONSTRAINT "post_comment_image_comment_id_fkey" FOREIGN KEY ("comment_id") REFERENCES "post_comment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_comment" ADD CONSTRAINT "post_comment_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "post_comment" ADD CONSTRAINT "post_comment_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "post_comment" ADD CONSTRAINT "post_comment_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "post_comment"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "post_reaction" ADD CONSTRAINT "post_reaction_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "post_reaction" ADD CONSTRAINT "post_reaction_comment_id_fkey" FOREIGN KEY ("comment_id") REFERENCES "post_comment"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
