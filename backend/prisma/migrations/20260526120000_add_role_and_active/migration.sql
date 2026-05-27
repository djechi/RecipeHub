-- Migrate is_admin to role, then drop is_admin
ALTER TABLE "users" ADD COLUMN "role" TEXT NOT NULL DEFAULT 'user';
ALTER TABLE "users" ADD COLUMN "active" BOOLEAN NOT NULL DEFAULT true;

UPDATE "users" SET "role" = 'admin' WHERE "is_admin" = true;

ALTER TABLE "users" DROP COLUMN "is_admin";
