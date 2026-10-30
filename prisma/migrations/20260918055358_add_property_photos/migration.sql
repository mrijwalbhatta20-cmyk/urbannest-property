/*
  Warnings:

  - A unique constraint covering the columns `[coverPhotoId]` on the table `Property` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Property" ADD COLUMN     "coverPhotoId" TEXT;

-- CreateTable
CREATE TABLE "PropertyPhoto" (
    "id" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "objectKey" VARCHAR(512) NOT NULL,
    "filename" VARCHAR(255) NOT NULL,
    "mimeType" VARCHAR(100) NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "altText" VARCHAR(300),
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PropertyPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PropertyPhoto_objectKey_key" ON "PropertyPhoto"("objectKey");

-- CreateIndex
CREATE INDEX "PropertyPhoto_propertyId_sortOrder_createdAt_idx" ON "PropertyPhoto"("propertyId", "sortOrder", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Property_coverPhotoId_key" ON "Property"("coverPhotoId");

-- AddForeignKey
ALTER TABLE "Property" ADD CONSTRAINT "Property_coverPhotoId_fkey" FOREIGN KEY ("coverPhotoId") REFERENCES "PropertyPhoto"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PropertyPhoto" ADD CONSTRAINT "PropertyPhoto_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;
