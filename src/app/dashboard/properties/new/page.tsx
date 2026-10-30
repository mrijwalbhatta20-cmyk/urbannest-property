import { getOrCreateUser } from "@/lib/auth/get-or-create-user";
import PropertyEditor from "@/components/property/property-editor";

export default async function NewPropertyPage() {
  await getOrCreateUser();
  return <PropertyEditor />;
}
