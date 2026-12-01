import { getPublicCatalog } from "@/lib/catalog/public";
import CompareListing from "./compare-listing";

export const dynamic = "force-dynamic";

export default async function ComparePage() {
  const catalog = await getPublicCatalog();
  return <CompareListing catalog={catalog} />;
}
