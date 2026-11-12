-- CreateEnum
CREATE TYPE "FolioStatus" AS ENUM ('OPEN', 'CLOSED');

-- CreateEnum
CREATE TYPE "FolioItemType" AS ENUM ('ROOM', 'SERVICE', 'EXTRA');

-- CreateEnum
CREATE TYPE "HouseKeepingType" AS ENUM ('CLEANING', 'MAINTENANCE');

-- CreateEnum
CREATE TYPE "HouseKeepingStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'DONE');

-- AlterTable
ALTER TABLE "Guest" ADD COLUMN     "idUrl" TEXT;

-- AlterTable
ALTER TABLE "Reservation" ADD COLUMN     "checkedInAt" TIMESTAMP(3),
ADD COLUMN     "checkedOutAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "Folio" (
    "id" SERIAL NOT NULL,
    "status" "FolioStatus" NOT NULL DEFAULT 'OPEN',
    "reservationId" INTEGER NOT NULL,
    "closedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Folio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FolioItem" (
    "id" SERIAL NOT NULL,
    "folioId" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "type" "FolioItemType" NOT NULL DEFAULT 'EXTRA',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FolioItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HouseKeepingTask" (
    "id" SERIAL NOT NULL,
    "taskType" "HouseKeepingType" NOT NULL DEFAULT 'CLEANING',
    "status" "HouseKeepingStatus" NOT NULL DEFAULT 'PENDING',
    "note" TEXT,
    "roomId" INTEGER NOT NULL,
    "createdById" INTEGER,
    "assignedToId" INTEGER,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HouseKeepingTask_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Folio_reservationId_key" ON "Folio"("reservationId");

-- CreateIndex
CREATE INDEX "FolioItem_folioId_idx" ON "FolioItem"("folioId");

-- CreateIndex
CREATE INDEX "HouseKeepingTask_status_idx" ON "HouseKeepingTask"("status");

-- CreateIndex
CREATE INDEX "HouseKeepingTask_roomId_idx" ON "HouseKeepingTask"("roomId");

-- CreateIndex
CREATE INDEX "HouseKeepingTask_assignedToId_idx" ON "HouseKeepingTask"("assignedToId");

-- AddForeignKey
ALTER TABLE "Folio" ADD CONSTRAINT "Folio_reservationId_fkey" FOREIGN KEY ("reservationId") REFERENCES "Reservation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FolioItem" ADD CONSTRAINT "FolioItem_folioId_fkey" FOREIGN KEY ("folioId") REFERENCES "Folio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HouseKeepingTask" ADD CONSTRAINT "HouseKeepingTask_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HouseKeepingTask" ADD CONSTRAINT "HouseKeepingTask_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HouseKeepingTask" ADD CONSTRAINT "HouseKeepingTask_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
