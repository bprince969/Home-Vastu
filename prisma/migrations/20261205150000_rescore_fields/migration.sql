-- AlterTable
ALTER TABLE "Report" ADD COLUMN "rescoreUsed" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Report" ADD COLUMN "rescoreRazorpayOrderId" TEXT;
ALTER TABLE "Report" ADD COLUMN "rescorePendingDraftId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Report_rescoreRazorpayOrderId_key" ON "Report"("rescoreRazorpayOrderId");
