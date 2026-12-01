import { getPublicCatalog } from "@/lib/catalog/public";
import WishlistListing from "./wishlist-listing";

export const dynamic = "force-dynamic";

export default async function WishlistPage() {
  const catalog = await getPublicCatalog();
  return <WishlistListing catalog={catalog} />;
}
