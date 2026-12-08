-- AlterTable
ALTER TABLE "Draft" ADD COLUMN "slopeDirectionDegrees" REAL;
ALTER TABLE "Draft" ADD COLUMN "slopeDirectionLabel" TEXT;

-- AlterTable
ALTER TABLE "Report" ADD COLUMN "slopeDirectionLabel" TEXT;

-- CreateTable
CREATE TABLE "BrokerAccount" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyName" TEXT NOT NULL,
    "brandName" TEXT NOT NULL,
    "contactEmail" TEXT NOT NULL,
    "contactPhone" TEXT,
    "token" TEXT NOT NULL,
    "creditBalance" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "SeasonalCampaignSend" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "campaignKey" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "sentAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SeasonalCampaignSend_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Order" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "draftId" TEXT NOT NULL,
    "packageKey" TEXT NOT NULL,
    "amountPaise" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'created',
    "razorpayOrderId" TEXT,
    "razorpayPaymentId" TEXT,
    "razorpaySignature" TEXT,
    "upsellRazorpayOrderId" TEXT,
    "appliedReferralId" TEXT,
    "claimedCreditReferralId" TEXT,
    "brokerId" TEXT,
    "buyerName" TEXT,
    "buyerPhone" TEXT,
    "buyerEmail" TEXT,
    "referralCode" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Order_draftId_fkey" FOREIGN KEY ("draftId") REFERENCES "Draft" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Order_brokerId_fkey" FOREIGN KEY ("brokerId") REFERENCES "BrokerAccount" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Order" ("amountPaise", "appliedReferralId", "buyerEmail", "buyerName", "buyerPhone", "claimedCreditReferralId", "createdAt", "draftId", "id", "packageKey", "razorpayOrderId", "razorpayPaymentId", "razorpaySignature", "referralCode", "status", "updatedAt", "upsellRazorpayOrderId") SELECT "amountPaise", "appliedReferralId", "buyerEmail", "buyerName", "buyerPhone", "claimedCreditReferralId", "createdAt", "draftId", "id", "packageKey", "razorpayOrderId", "razorpayPaymentId", "razorpaySignature", "referralCode", "status", "updatedAt", "upsellRazorpayOrderId" FROM "Order";
DROP TABLE "Order";
ALTER TABLE "new_Order" RENAME TO "Order";
CREATE UNIQUE INDEX "Order_razorpayOrderId_key" ON "Order"("razorpayOrderId");
CREATE UNIQUE INDEX "Order_upsellRazorpayOrderId_key" ON "Order"("upsellRazorpayOrderId");
CREATE INDEX "Order_status_idx" ON "Order"("status");
CREATE INDEX "Order_createdAt_idx" ON "Order"("createdAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "BrokerAccount_token_key" ON "BrokerAccount"("token");

-- CreateIndex
CREATE UNIQUE INDEX "SeasonalCampaignSend_campaignKey_orderId_key" ON "SeasonalCampaignSend"("campaignKey", "orderId");

