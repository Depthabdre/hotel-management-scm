-- CreateEnum
CREATE TYPE "FolioCategory" AS ENUM ('ROOM', 'ROOM_SERVICE', 'RESTAURANT', 'BREAKFAST', 'BAR', 'MINIBAR', 'SPA', 'LAUNDRY', 'PARKING', 'TRANSPORT', 'TOUR', 'CONFERENCE', 'TELEPHONE', 'INTERNET', 'GIFT_SHOP', 'DAMAGE', 'OTHER');

-- Replace FolioItem.type with FolioItem.category, preserving the ROOM charge mapping
ALTER TABLE "FolioItem" ADD COLUMN "category" "FolioCategory" NOT NULL DEFAULT 'OTHER';
UPDATE "FolioItem" SET "category" = 'ROOM' WHERE "type" = 'ROOM';
ALTER TABLE "FolioItem" DROP COLUMN "type";

-- DropEnum
DROP TYPE "FolioItemType";
