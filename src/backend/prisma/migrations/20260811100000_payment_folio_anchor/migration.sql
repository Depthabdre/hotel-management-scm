-- Every payment now belongs to a folio (the ledger). Backfill folioId, then drop the reservation link.

-- Make sure any reservation that already has a payment has a folio to anchor it to.
INSERT INTO "Folio" ("reservationId", "status", "createdAt", "updatedAt")
SELECT DISTINCT p."reservationId", 'OPEN'::"FolioStatus", now(), now()
FROM "Payment" p
WHERE p."reservationId" IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM "Folio" f WHERE f."reservationId" = p."reservationId");

ALTER TABLE "Payment" ADD COLUMN "folioId" INTEGER;

-- Invoice payments inherit the folio their invoice was issued from.
UPDATE "Payment" p SET "folioId" = i."folioId"
FROM "Invoice" i WHERE p."invoiceId" = i."id";

-- Deposits (reservation-linked) inherit the reservation's folio.
UPDATE "Payment" p SET "folioId" = f."id"
FROM "Folio" f WHERE p."folioId" IS NULL AND p."reservationId" = f."reservationId";

ALTER TABLE "Payment" ALTER COLUMN "folioId" SET NOT NULL;
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_folioId_fkey"
  FOREIGN KEY ("folioId") REFERENCES "Folio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "Payment_folioId_idx" ON "Payment"("folioId");

ALTER TABLE "Payment" DROP CONSTRAINT "Payment_reservationId_fkey";
DROP INDEX "Payment_reservationId_idx";
ALTER TABLE "Payment" DROP COLUMN "reservationId";
