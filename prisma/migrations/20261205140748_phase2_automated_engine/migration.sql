-- AlterTable
ALTER TABLE "Report" ADD COLUMN "directionDegrees" REAL;
ALTER TABLE "Report" ADD COLUMN "planJson" TEXT;

-- AlterTable
ALTER TABLE "Rule" ADD COLUMN "condition" TEXT;

-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nameEn" TEXT NOT NULL,
    "nameHi" TEXT NOT NULL,
    "imageUrl" TEXT,
    "priceRangeText" TEXT NOT NULL,
    "amazonUrl" TEXT,
    "flipkartUrl" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "AiUsage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "draftId" TEXT,
    "orderId" TEXT,
    "provider" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "inputTokens" INTEGER NOT NULL DEFAULT 0,
    "outputTokens" INTEGER NOT NULL DEFAULT 0,
    "costUsd" REAL NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Draft" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "mode" TEXT NOT NULL DEFAULT 'home',
    "language" TEXT NOT NULL DEFAULT 'en',
    "campaignSlug" TEXT,
    "planAssetId" TEXT,
    "planJson" TEXT,
    "confirmed" BOOLEAN NOT NULL DEFAULT false,
    "directionDegrees" REAL,
    "directionMethod" TEXT,
    "directionLabel" TEXT,
    "directionStability" TEXT,
    "contactName" TEXT,
    "contactPhone" TEXT,
    "contactEmail" TEXT,
    "consentMarketing" BOOLEAN NOT NULL DEFAULT false,
    "step" TEXT NOT NULL DEFAULT 'upload',
    "utm" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Draft_planAssetId_fkey" FOREIGN KEY ("planAssetId") REFERENCES "Asset" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Draft" ("campaignSlug", "consentMarketing", "contactEmail", "contactName", "contactPhone", "createdAt", "directionDegrees", "directionLabel", "directionMethod", "id", "language", "mode", "planAssetId", "step", "updatedAt", "utm") SELECT "campaignSlug", "consentMarketing", "contactEmail", "contactName", "contactPhone", "createdAt", "directionDegrees", "directionLabel", "directionMethod", "id", "language", "mode", "planAssetId", "step", "updatedAt", "utm" FROM "Draft";
DROP TABLE "Draft";
ALTER TABLE "new_Draft" RENAME TO "Draft";
CREATE INDEX "Draft_createdAt_idx" ON "Draft"("createdAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "AiUsage_createdAt_idx" ON "AiUsage"("createdAt");
