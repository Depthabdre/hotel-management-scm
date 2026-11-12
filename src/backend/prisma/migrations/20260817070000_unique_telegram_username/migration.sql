-- Two accounts cannot share a Telegram handle, otherwise one person is mentioned repeatedly
-- in a single group alert. Clear duplicates first, keeping the earliest account for each handle.
UPDATE "User" u
SET "telegramUsername" = NULL
WHERE "telegramUsername" IS NOT NULL
  AND id > (
    SELECT MIN(x.id) FROM "User" x WHERE x."telegramUsername" = u."telegramUsername"
  );

-- CreateIndex
CREATE UNIQUE INDEX "User_telegramUsername_key" ON "User"("telegramUsername");
