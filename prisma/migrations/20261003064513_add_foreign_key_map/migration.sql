-- RenameForeignKey
ALTER TABLE "CategoryManga" RENAME CONSTRAINT "CategoryManga_category_id_fkey" TO "fk_categoryId_category_categoryManga";

-- RenameForeignKey
ALTER TABLE "CategoryManga" RENAME CONSTRAINT "CategoryManga_manga_id_fkey" TO "fk_mangaId_manga_categoryManga";

-- RenameForeignKey
ALTER TABLE "author_manga" RENAME CONSTRAINT "author_manga_author_id_fkey" TO "fk_authorId_author_authorManga";

-- RenameForeignKey
ALTER TABLE "author_manga" RENAME CONSTRAINT "author_manga_manga_id_fkey" TO "fk_mangaId_manga_authorManga";

-- RenameForeignKey
ALTER TABLE "bookmarks" RENAME CONSTRAINT "bookmarks_chapter_id_fkey" TO "fk_chapterId_chapter_bookmark";

-- RenameForeignKey
ALTER TABLE "bookmarks" RENAME CONSTRAINT "bookmarks_manga_id_fkey" TO "fk_mangaId_manga_bookmark";

-- RenameForeignKey
ALTER TABLE "bookmarks" RENAME CONSTRAINT "bookmarks_user_id_fkey" TO "fk_userId_user_bookmark";

-- RenameForeignKey
ALTER TABLE "chapter" RENAME CONSTRAINT "chapter_manga_id_fkey" TO "fk_mangaId_manga_chapter";

-- RenameForeignKey
ALTER TABLE "chapter" RENAME CONSTRAINT "chapter_user_id_fkey" TO "fk_userId_user_chapter";

-- RenameForeignKey
ALTER TABLE "chapter_comment" RENAME CONSTRAINT "chapter_comment_chapter_id_fkey" TO "fk_chapterId_chapter_chapterComment";

-- RenameForeignKey
ALTER TABLE "chapter_comment" RENAME CONSTRAINT "chapter_comment_parent_id_fkey" TO "fk_parentId_chapterComment";

-- RenameForeignKey
ALTER TABLE "chapter_comment" RENAME CONSTRAINT "chapter_comment_user_id_fkey" TO "fk_userId_user_chapterComment";

-- RenameForeignKey
ALTER TABLE "chapter_comment_image" RENAME CONSTRAINT "chapter_comment_image_comment_id_fkey" TO "fk_commentId_chapterComment_chapterCommentImange";

-- RenameForeignKey
ALTER TABLE "chapter_reaction" RENAME CONSTRAINT "chapter_reaction_comment_id_fkey" TO "fk_commentId_chapterComment_chapterReaction";

-- RenameForeignKey
ALTER TABLE "chapter_reaction" RENAME CONSTRAINT "chapter_reaction_user_id_fkey" TO "fk_userId_user_chapterReaction";

-- RenameForeignKey
ALTER TABLE "comment" RENAME CONSTRAINT "comment_user_id_fkey" TO "fk_userId_user_comment";

-- RenameForeignKey
ALTER TABLE "comment_images" RENAME CONSTRAINT "comment_images_comment_id_fkey" TO "fk_commentId_comment_commentImage";

-- RenameForeignKey
ALTER TABLE "favorites" RENAME CONSTRAINT "favorites_chapter_id_fkey" TO "fk_chapterId_chapter_favorite";

-- RenameForeignKey
ALTER TABLE "favorites" RENAME CONSTRAINT "favorites_manga_id_fkey" TO "fk_mangaId_manga_favorite";

-- RenameForeignKey
ALTER TABLE "favorites" RENAME CONSTRAINT "favorites_user_id_fkey" TO "fk_userId_user_favorite";

-- RenameForeignKey
ALTER TABLE "manga" RENAME CONSTRAINT "manga_status_id_fkey" TO "fk_statusId_status_manga";

-- RenameForeignKey
ALTER TABLE "manga" RENAME CONSTRAINT "manga_type_id_fkey" TO "fk_typeId_comictype_manga";

-- RenameForeignKey
ALTER TABLE "manga" RENAME CONSTRAINT "manga_user_id_fkey" TO "fk_userId_user_manga";

-- RenameForeignKey
ALTER TABLE "manga_comment" RENAME CONSTRAINT "manga_comment_manga_id_fkey" TO "fk_mangaId_manga_mangaComment";

-- RenameForeignKey
ALTER TABLE "manga_comment" RENAME CONSTRAINT "manga_comment_parent_id_fkey" TO "fk_parentId_mangaComment";

-- RenameForeignKey
ALTER TABLE "manga_comment" RENAME CONSTRAINT "manga_comment_user_id_fkey" TO "fk_userId_user_mangaComment";

-- RenameForeignKey
ALTER TABLE "manga_comment_image" RENAME CONSTRAINT "manga_comment_image_comment_id_fkey" TO "fk_commentId_mangaComment_mangaCommentImage";

-- RenameForeignKey
ALTER TABLE "manga_reaction" RENAME CONSTRAINT "manga_reaction_comment_id_fkey" TO "fk_commentId_mangaComment_mangaReaction";

-- RenameForeignKey
ALTER TABLE "manga_reaction" RENAME CONSTRAINT "manga_reaction_user_id_fkey" TO "fk_userId_user_mangaReaction";

-- RenameForeignKey
ALTER TABLE "post_comment" RENAME CONSTRAINT "post_comment_parent_id_fkey" TO "fk_parentId_postComment_postComment";

-- RenameForeignKey
ALTER TABLE "post_comment" RENAME CONSTRAINT "post_comment_post_id_fkey" TO "fk_postId_post_postComment";

-- RenameForeignKey
ALTER TABLE "post_comment" RENAME CONSTRAINT "post_comment_user_id_fkey" TO "fk_userId_user_postComment";

-- RenameForeignKey
ALTER TABLE "post_comment_image" RENAME CONSTRAINT "post_comment_image_comment_id_fkey" TO "fk_commentId_postComment_postCommentImage";

-- RenameForeignKey
ALTER TABLE "post_reaction" RENAME CONSTRAINT "post_reaction_comment_id_fkey" TO "fk_commentId_postComment_postReaction";

-- RenameForeignKey
ALTER TABLE "post_reaction" RENAME CONSTRAINT "post_reaction_user_id_fkey" TO "fk_userId_user_postReaction";

-- RenameForeignKey
ALTER TABLE "posts" RENAME CONSTRAINT "posts_manga_id_fkey" TO "fk_mangaId_manga_post";

-- RenameForeignKey
ALTER TABLE "posts" RENAME CONSTRAINT "posts_user_id_fkey" TO "fk_userId_user_post";

-- RenameForeignKey
ALTER TABLE "ratings" RENAME CONSTRAINT "ratings_manga_id_fkey" TO "fk_mangaId_manga_rating";

-- RenameForeignKey
ALTER TABLE "ratings" RENAME CONSTRAINT "ratings_user_id_fkey" TO "fk_userId_user_rating";

-- RenameForeignKey
ALTER TABLE "reaction" RENAME CONSTRAINT "reaction_comment_id_fkey" TO "fk_commentId_comment_reaction";

-- RenameForeignKey
ALTER TABLE "reaction" RENAME CONSTRAINT "reaction_user_id_fkey" TO "fk_userId_user_reaction";

-- RenameForeignKey
ALTER TABLE "users" RENAME CONSTRAINT "users_role_id_fkey" TO "fk_roleId_role_user";
