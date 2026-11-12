-- A null `type` means the seasonal price applies to every room type ("All").
ALTER TABLE "SeasonalPrice" ALTER COLUMN "type" DROP NOT NULL;
