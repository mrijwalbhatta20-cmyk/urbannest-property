-- CreateEnum
CREATE TYPE "AreaUnit" AS ENUM ('SQ_FT', 'SQ_M');

-- AlterTable
ALTER TABLE "Property" ADD COLUMN     "addressLine1" VARCHAR(200),
ADD COLUMN     "bathrooms" DECIMAL(5,2),
ADD COLUMN     "bedrooms" INTEGER,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "floorArea" DECIMAL(12,2),
ADD COLUMN     "floorAreaUnit" "AreaUnit" NOT NULL DEFAULT 'SQ_FT',
ADD COLUMN     "postalCode" VARCHAR(20),
ADD COLUMN     "region" VARCHAR(100);
