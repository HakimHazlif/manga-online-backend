-- AlterTable
ALTER TABLE "users" ADD COLUMN     "email_change_token" VARCHAR(255),
ADD COLUMN     "email_verification_token" VARCHAR(255),
ADD COLUMN     "locked_until" TIMESTAMP(0),
ADD COLUMN     "loginAttempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "pendingEmail" TEXT,
ADD COLUMN     "refresh_token_family" VARCHAR(100),
ADD COLUMN     "refresh_token_issued_at" TIMESTAMP(0);

-- RenameIndex
ALTER INDEX "user__chapter_comment_unique" RENAME TO "user_chapter_comment_unique";
