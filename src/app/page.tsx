import Storefront from "./storefront";
import { getPublicCatalog } from "@/lib/catalog/public";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const catalog = await getPublicCatalog();
  return <Storefront catalog={catalog} />;
}
