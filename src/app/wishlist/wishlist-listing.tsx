"use client";

import Link from "next/link";
import { Trash2 } from "lucide-react";
import type { PublicCatalog } from "@/lib/catalog/types";
import { useWishlist } from "@/lib/wishlist/store";
import CatalogProductCard from "@/app/catalog/product-card";
import { useStoreLocale } from "@/lib/i18n/use-store-locale";

export default function WishlistListing({ catalog }: { catalog: PublicCatalog }) {
  const wishlist = useWishlist();
  const { locale } = useStoreLocale();
  const isArabic = locale === "ar";
  const products = catalog.products.filter((product) => wishlist.ids.includes(product.id));

  return (
    <main className="site-shell catalog-page">
      <p className="section-kicker">{isArabic ? "محفوظاتك" : "VOS FAVORIS"}</p>
      <div className="catalog-heading-row">
        <h1 className="section-title">{isArabic ? "قائمة الأمنيات" : "Liste de souhaits"}</h1>
        {products.length > 0 && (
          <button className="outline-button" type="button" onClick={wishlist.clear}><Trash2 size={15} />{isArabic ? "مسح الكل" : "Tout supprimer"}</button>
        )}
      </div>
      {products.length ? (
        <div className="product-grid">{products.map((product) => <CatalogProductCard product={product} key={product.id} />)}</div>
      ) : (
        <p className="catalogue-empty">{isArabic ? "لم تضيفي أي منتج بعد." : "Vous n’avez encore ajouté aucun produit."} <Link href="/">{isArabic ? "اكتشفي المتجر" : "Découvrir la boutique"}</Link></p>
      )}
    </main>
  );
}
