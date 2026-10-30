-- CreateEnum
CREATE TYPE "EnquiryKind" AS ENUM ('GENERAL', 'VIEWING');

-- CreateEnum
CREATE TYPE "EnquiryStatus" AS ENUM ('NEW', 'CONTACTED', 'CLOSED');

-- CreateTable
CREATE TABLE "Enquiry" (
    "id" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "requestId" VARCHAR(36) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "phone" VARCHAR(40) NOT NULL DEFAULT '',
    "message" VARCHAR(3000) NOT NULL,
    "kind" "EnquiryKind" NOT NULL DEFAULT 'GENERAL',
    "preferredDate" DATE,
    "status" "EnquiryStatus" NOT NULL DEFAULT 'NEW',
    "consentedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Enquiry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EnquiryLimit" (
    "key" VARCHAR(80) NOT NULL,
    "count" INTEGER NOT NULL,
    "resetAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EnquiryLimit_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "Enquiry_requestId_key" ON "Enquiry"("requestId");

-- CreateIndex
CREATE INDEX "Enquiry_propertyId_createdAt_id_idx" ON "Enquiry"("propertyId", "createdAt", "id");

-- CreateIndex
CREATE INDEX "Enquiry_propertyId_status_createdAt_idx" ON "Enquiry"("propertyId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "EnquiryLimit_resetAt_idx" ON "EnquiryLimit"("resetAt");

-- AddForeignKey
ALTER TABLE "Enquiry" ADD CONSTRAINT "Enquiry_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;
