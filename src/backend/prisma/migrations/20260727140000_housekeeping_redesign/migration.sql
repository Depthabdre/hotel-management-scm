UPDATE "HouseKeepingTask" SET "status" = 'PENDING' WHERE "status" = 'IN_PROGRESS';

ALTER TABLE "HouseKeepingTask" ALTER COLUMN "status" DROP DEFAULT;
CREATE TYPE "HouseKeepingStatus_new" AS ENUM ('PENDING', 'DONE');
ALTER TABLE "HouseKeepingTask" ALTER COLUMN "status" TYPE "HouseKeepingStatus_new" USING ("status"::text::"HouseKeepingStatus_new");
ALTER TABLE "HouseKeepingTask" ALTER COLUMN "status" SET DEFAULT 'PENDING';
DROP TYPE "HouseKeepingStatus";
ALTER TYPE "HouseKeepingStatus_new" RENAME TO "HouseKeepingStatus";

ALTER TABLE "HouseKeepingTask" DROP CONSTRAINT IF EXISTS "HouseKeepingTask_assignedToId_fkey";
DROP INDEX IF EXISTS "HouseKeepingTask_assignedToId_idx";
ALTER TABLE "HouseKeepingTask" DROP COLUMN "assignedToId";
