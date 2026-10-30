-- Additive: existing listings stay readable; agents must pin a location on their next save.
ALTER TABLE "Property"
 ADD COLUMN "latitude" DECIMAL(10,7),
 ADD COLUMN "longitude" DECIMAL(10,7),
 ADD COLUMN "place_id" VARCHAR(300),
 ADD COLUMN "formatted_address" VARCHAR(500),
 ADD COLUMN "address_components" JSONB,
 ADD COLUMN "show_exact_location" BOOLEAN NOT NULL DEFAULT false,
 ADD COLUMN "listingIntent" VARCHAR(10) NOT NULL DEFAULT 'SALE',
 ADD COLUMN "parking" INTEGER,
 ADD COLUMN "features" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "Property" ADD CONSTRAINT "Property_location_range" CHECK (
 ("latitude" IS NULL AND "longitude" IS NULL) OR
 ("latitude" IS NOT NULL AND "longitude" IS NOT NULL AND "latitude" BETWEEN -90 AND 90 AND "longitude" BETWEEN -180 AND 180)
);
ALTER TABLE "Property" ADD CONSTRAINT "Property_intent" CHECK ("listingIntent" IN ('SALE','RENT','SOLD'));
ALTER TABLE "Property" ADD CONSTRAINT "Property_parking" CHECK ("parking" IS NULL OR "parking" BETWEEN 0 AND 100);
ALTER TABLE "PropertyPhoto" ADD COLUMN "caption" VARCHAR(300), ADD COLUMN "category" VARCHAR(20) NOT NULL DEFAULT 'OTHER';
ALTER TABLE "PropertyPhoto" ADD CONSTRAINT "PropertyPhoto_category" CHECK ("category" IN ('OTHER','EXTERIOR','LIVING','BEDROOM','OUTDOOR','FLOOR_PLAN'));
