-- Links a Mini App booking back to the Telegram account that made it.
ALTER TABLE "Guest" ADD COLUMN "telegramUserId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Guest_telegramUserId_key" ON "Guest"("telegramUserId");
