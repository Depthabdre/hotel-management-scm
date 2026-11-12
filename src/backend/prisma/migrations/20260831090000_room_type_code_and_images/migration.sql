-- A stable short identifier for a type, so a rename does not change how it is referenced.
ALTER TABLE "RoomType" ADD COLUMN "code" TEXT;

UPDATE "RoomType"
SET "code" = upper(trim(both '_' from regexp_replace(trim("name"), '[^a-zA-Z0-9]+', '_', 'g')));

-- Names are unique but punctuation collapses, so two names can derive the same code.
UPDATE "RoomType" t
SET "code" = t."code" || '_' || t."id"
WHERE EXISTS (SELECT 1 FROM "RoomType" o WHERE o."code" = t."code" AND o."id" <> t."id");

ALTER TABLE "RoomType" ALTER COLUMN "code" SET NOT NULL;
CREATE UNIQUE INDEX "RoomType_code_key" ON "RoomType"("code");

-- Renamed to match the API, which calls these images with a cover rather than photos.
ALTER TABLE "RoomTypePhoto" RENAME TO "RoomTypeImage";
ALTER TABLE "RoomTypeImage" RENAME COLUMN "isPrimary" TO "isCover";
ALTER TABLE "RoomTypeImage" ADD COLUMN "caption" TEXT;

ALTER TABLE "RoomTypeImage" RENAME CONSTRAINT "RoomTypePhoto_pkey" TO "RoomTypeImage_pkey";
ALTER TABLE "RoomTypeImage" RENAME CONSTRAINT "RoomTypePhoto_roomTypeId_fkey" TO "RoomTypeImage_roomTypeId_fkey";
ALTER INDEX "RoomTypePhoto_roomTypeId_position_idx" RENAME TO "RoomTypeImage_roomTypeId_position_idx";
ALTER SEQUENCE "RoomTypePhoto_id_seq" RENAME TO "RoomTypeImage_id_seq";
