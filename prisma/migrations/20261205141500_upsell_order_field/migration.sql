-- AlterTable
ALTER TABLE "Order" ADD COLUMN "upsellRazorpayOrderId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Order_upsellRazorpayOrderId_key" ON "Order"("upsellRazorpayOrderId");
