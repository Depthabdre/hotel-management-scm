-- A payment can now belong to a reservation (a prepayment/deposit) instead of an invoice.
ALTER TABLE "Payment" ALTER COLUMN "invoiceId" DROP NOT NULL;
ALTER TABLE "Payment" ADD COLUMN "reservationId" INTEGER;

ALTER TABLE "Payment" ADD CONSTRAINT "Payment_reservationId_fkey"
  FOREIGN KEY ("reservationId") REFERENCES "Reservation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "Payment_reservationId_idx" ON "Payment"("reservationId");
