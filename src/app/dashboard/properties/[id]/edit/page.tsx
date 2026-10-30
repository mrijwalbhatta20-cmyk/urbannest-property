import { emptyLocation, type LocationValue } from "@/lib/property-location";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getOrCreateUser } from "@/lib/auth/get-or-create-user";
import PropertyEditor from "@/components/property/property-editor";

export default async function EditPropertyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getOrCreateUser();
  const { id } = await params;
  const property = await db.property.findFirst({
    where: { id, userId: user.id },
    include: {
      photos: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          filename: true,
          altText: true,
          caption: true,
          category: true,
        },
      },
    },
  });
  if (!property) notFound();

  return (
    <PropertyEditor
      key={property.id}
      initial={{
        id: property.id,
        propertyLocation: {
          ...emptyLocation,
          lat: property.latitude == null ? null : Number(property.latitude),
          lng: property.longitude == null ? null : Number(property.longitude),
          placeId: property.placeId ?? "",
          formattedAddress: property.formattedAddress ?? "",
          showExactLocation: property.showExactLocation,
          addressComponents: (property.addressComponents as
            LocationValue["addressComponents"] | null) ?? {
            ...emptyLocation.addressComponents,
            street: property.addressLine1 ?? "",
            city: property.city,
            region: property.region ?? "",
            postalCode: property.postalCode ?? "",
          },
        },
        listingIntent: property.listingIntent,
        parking: property.parking?.toString() ?? "",
        features: property.features,
        title: property.title,
        market: property.market,
        city: property.city,
        price: property.price.toString(),
        addressLine1: property.addressLine1 ?? "",
        region: property.region ?? "",
        postalCode: property.postalCode ?? "",
        bedrooms: property.bedrooms?.toString() ?? "",
        bathrooms: property.bathrooms?.toString() ?? "",
        floorArea: property.floorArea?.toString() ?? "",
        floorAreaUnit: property.floorAreaUnit,
        description: property.description ?? "",
        coverPhotoId: property.coverPhotoId,
        photos: property.photos,
      }}
    />
  );
}
