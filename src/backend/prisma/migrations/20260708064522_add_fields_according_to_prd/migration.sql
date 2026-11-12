-- CreateEnum
CREATE TYPE "ReservationSource" AS ENUM ('WALK_IN', 'ONLINE', 'PHONE');

-- AlterTable
ALTER TABLE "Guest" ADD COLUMN     "nationality" TEXT;

-- AlterTable
ALTER TABLE "Reservation" ADD COLUMN     "adults" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "children" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "notes" TEXT,
ADD COLUMN     "source" "ReservationSource" NOT NULL DEFAULT 'WALK_IN';

-- CreateIndex
CREATE INDEX "Reservation_guestId_idx" ON "Reservation"("guestId");

-- CreateIndex
CREATE INDEX "Reservation_createdById_idx" ON "Reservation"("createdById");
