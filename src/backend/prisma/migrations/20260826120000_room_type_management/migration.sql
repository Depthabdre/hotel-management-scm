-- Room types become a managed table. Price, capacity, amenities and description move off Room,
-- because a hotel prices and describes a type, not each physical unit.

-- The enum occupies the RoomType type name, so free it before creating the table.
ALTER TYPE "RoomType" RENAME TO "RoomTypeEnum";

-- CreateTable
CREATE TABLE "RoomType" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "basePrice" DECIMAL(10,2) NOT NULL,
    "capacity" INTEGER NOT NULL,
    "amenities" TEXT[],
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RoomType_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "RoomType_name_key" ON "RoomType"("name");

CREATE TABLE "RoomTypePhoto" (
    "id" SERIAL NOT NULL,
    "roomTypeId" INTEGER NOT NULL,
    "url" TEXT NOT NULL,
    "publicId" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RoomTypePhoto_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "RoomTypePhoto_roomTypeId_position_idx" ON "RoomTypePhoto"("roomTypeId", "position");

CREATE TABLE "Amenity" (
    "id" SERIAL NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "icon" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Amenity_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Amenity_key_key" ON "Amenity"("key");

-- Refuse to guess. One price per type or the migration stops. Deactivated rooms are ignored:
-- a decommissioned unit's stale rate should neither block the migration nor set the price.
DO $$
DECLARE conflicting TEXT;
BEGIN
    SELECT string_agg(t::text, ', ') INTO conflicting
    FROM (
        SELECT "type" AS t
        FROM "Room"
        GROUP BY "type"
        HAVING count(DISTINCT "baseRate") FILTER (WHERE "active") > 1
            OR count(DISTINCT "maxOccupancy") FILTER (WHERE "active") > 1
    ) bad;

    IF conflicting IS NOT NULL THEN
        RAISE EXCEPTION
            'Rooms of the same type disagree on price or capacity (%). Reconcile them before migrating.',
            conflicting;
    END IF;
END $$;

-- Seed one row per type actually in use, carrying its price and capacity across.
INSERT INTO "RoomType" ("name", "basePrice", "capacity", "amenities", "updatedAt")
SELECT
    initcap(replace(r."type"::text, '_', ' ')) AS name,
    COALESCE(max(r."baseRate") FILTER (WHERE r."active"), max(r."baseRate")) AS "basePrice",
    COALESCE(max(r."maxOccupancy") FILTER (WHERE r."active"), max(r."maxOccupancy")) AS capacity,
    ARRAY[]::TEXT[],
    now()
FROM "Room" r
GROUP BY r."type";

-- Amenities and description come from one representative room, preferring an active one.
UPDATE "RoomType" rt
SET "amenities" = src."amenities",
    "description" = src."description"
FROM (
    SELECT DISTINCT ON (r."type")
        initcap(replace(r."type"::text, '_', ' ')) AS name,
        r."amenities",
        r."description"
    FROM "Room" r
    ORDER BY r."type", r."active" DESC, r."id"
) src
WHERE rt."name" = src."name";

-- An enum value with no rooms has no price to inherit. Keep the name so nothing is lost, but
-- create it inactive so it cannot be booked at a meaningless price until someone sets one.
INSERT INTO "RoomType" ("name", "basePrice", "capacity", "amenities", "active", "updatedAt")
SELECT initcap(replace(v, '_', ' ')), 0, 1, ARRAY[]::TEXT[], false, now()
FROM unnest(enum_range(NULL::"RoomTypeEnum")::text[]) AS v
WHERE initcap(replace(v, '_', ' ')) NOT IN (SELECT "name" FROM "RoomType");

-- Point rooms at their type.
ALTER TABLE "Room" ADD COLUMN "roomTypeId" INTEGER;

UPDATE "Room" r
SET "roomTypeId" = rt."id"
FROM "RoomType" rt
WHERE rt."name" = initcap(replace(r."type"::text, '_', ' '));

ALTER TABLE "Room" ALTER COLUMN "roomTypeId" SET NOT NULL;

-- Point seasonal prices at their type. NULL keeps meaning "every type".
ALTER TABLE "SeasonalPrice" ADD COLUMN "roomTypeId" INTEGER;

UPDATE "SeasonalPrice" sp
SET "roomTypeId" = rt."id"
FROM "RoomType" rt
WHERE sp."type" IS NOT NULL
  AND rt."name" = initcap(replace(sp."type"::text, '_', ' '));

-- Drop what has moved.
ALTER TABLE "Room" DROP COLUMN "type";
ALTER TABLE "Room" DROP COLUMN "baseRate";
ALTER TABLE "Room" DROP COLUMN "maxOccupancy";
ALTER TABLE "Room" DROP COLUMN "amenities";
ALTER TABLE "Room" DROP COLUMN "description";
ALTER TABLE "SeasonalPrice" DROP COLUMN "type";

DROP TYPE "RoomTypeEnum";

-- CreateIndex
CREATE INDEX "Room_roomTypeId_idx" ON "Room"("roomTypeId");
CREATE INDEX "SeasonalPrice_roomTypeId_startDate_endDate_idx" ON "SeasonalPrice"("roomTypeId", "startDate", "endDate");
DROP INDEX IF EXISTS "SeasonalPrice_type_startDate_endDate_idx";

-- AddForeignKey
ALTER TABLE "Room" ADD CONSTRAINT "Room_roomTypeId_fkey"
    FOREIGN KEY ("roomTypeId") REFERENCES "RoomType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "RoomTypePhoto" ADD CONSTRAINT "RoomTypePhoto_roomTypeId_fkey"
    FOREIGN KEY ("roomTypeId") REFERENCES "RoomType"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "SeasonalPrice" ADD CONSTRAINT "SeasonalPrice_roomTypeId_fkey"
    FOREIGN KEY ("roomTypeId") REFERENCES "RoomType"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Catalogue seeded from the amenities already in use, plus the set shown in the designs.
INSERT INTO "Amenity" ("key", "label", "icon", "updatedAt") VALUES
    ('wifi', 'Wifi', 'wifi', now()),
    ('refrigerator', 'Refrigerator', 'refrigerator', now()),
    ('air_conditioner', 'Air Conditioner', 'air-vent', now()),
    ('city_view', 'City view', 'building', now()),
    ('washing_machine', 'Washing machine', 'washing-machine', now()),
    ('tv', 'TV', 'tv', now()),
    ('safe', 'Safe', 'lock', now()),
    ('desk', 'Desk', 'lamp-desk', now()),
    ('balcony', 'Balcony', 'fence', now()),
    ('bathtub', 'Bathtub', 'bath', now())
ON CONFLICT ("key") DO NOTHING;
