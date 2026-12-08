-- CreateTable
CREATE TABLE "FamilyShare" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "reportId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "revoked" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FamilyShare_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "Report" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Referral" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "ownerOrderId" TEXT NOT NULL,
    "creditPaise" INTEGER NOT NULL DEFAULT 5000,
    "redeemedByOrderId" TEXT,
    "redeemedAt" DATETIME,
    "creditClaimedOrderId" TEXT,
    "creditClaimedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Referral_ownerOrderId_fkey" FOREIGN KEY ("ownerOrderId") REFERENCES "Order" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Referral_redeemedByOrderId_fkey" FOREIGN KEY ("redeemedByOrderId") REFERENCES "Order" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Referral_creditClaimedOrderId_fkey" FOREIGN KEY ("creditClaimedOrderId") REFERENCES "Order" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Report" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "orderId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "planAssetId" TEXT,
    "planJson" TEXT,
    "directionLabel" TEXT,
    "directionDegrees" REAL,
    "firedRules" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "afterFixesScore" INTEGER NOT NULL,
    "selectedFixes" TEXT,
    "language" TEXT NOT NULL DEFAULT 'en',
    "pdfAssetId" TEXT,
    "pdfAssetIdHi" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending_pdf',
    "hindiPdfStatus" TEXT,
    "rescoreUsed" BOOLEAN NOT NULL DEFAULT false,
    "rescoreRazorpayOrderId" TEXT,
    "rescorePendingDraftId" TEXT,
    "shareCardAssetId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Report_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Report_pdfAssetId_fkey" FOREIGN KEY ("pdfAssetId") REFERENCES "Asset" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Report_pdfAssetIdHi_fkey" FOREIGN KEY ("pdfAssetIdHi") REFERENCES "Asset" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Report_shareCardAssetId_fkey" FOREIGN KEY ("shareCardAssetId") REFERENCES "Asset" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Report" ("afterFixesScore", "createdAt", "directionDegrees", "directionLabel", "firedRules", "hindiPdfStatus", "id", "language", "mode", "orderId", "pdfAssetId", "pdfAssetIdHi", "planAssetId", "planJson", "score", "selectedFixes", "slug", "status", "updatedAt") SELECT "afterFixesScore", "createdAt", "directionDegrees", "directionLabel", "firedRules", "hindiPdfStatus", "id", "language", "mode", "orderId", "pdfAssetId", "pdfAssetIdHi", "planAssetId", "planJson", "score", "selectedFixes", "slug", "status", "updatedAt" FROM "Report";
DROP TABLE "Report";
ALTER TABLE "new_Report" RENAME TO "Report";
CREATE UNIQUE INDEX "Report_orderId_key" ON "Report"("orderId");
CREATE UNIQUE INDEX "Report_slug_key" ON "Report"("slug");
CREATE UNIQUE INDEX "Report_rescoreRazorpayOrderId_key" ON "Report"("rescoreRazorpayOrderId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "FamilyShare_slug_key" ON "FamilyShare"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Referral_code_key" ON "Referral"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Referral_ownerOrderId_key" ON "Referral"("ownerOrderId");

-- CreateIndex
CREATE UNIQUE INDEX "Referral_redeemedByOrderId_key" ON "Referral"("redeemedByOrderId");

-- CreateIndex
CREATE UNIQUE INDEX "Referral_creditClaimedOrderId_key" ON "Referral"("creditClaimedOrderId");

