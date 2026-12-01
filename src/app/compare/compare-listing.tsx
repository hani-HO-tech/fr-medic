"use client";

import { Trash2 } from "lucide-react";
import type { PublicCatalog } from "@/lib/catalog/types";
import { useComparison } from "@/lib/comparison/store";
import CatalogProductCard from "@/app/catalog/product-card";
import { useStoreLocale } from "@/lib/i18n/use-store-locale";

export default function CompareListing({ catalog }: { catalog: PublicCatalog }) {
  const comparison = useComparison();
  const { locale } = useStoreLocale();
  const isArabic = locale === "ar";
  const products = catalog.products.filter((product) => comparison.ids.includes(product.id));

  return (
    <main className="site-shell catalog-page">
      <p className="section-kicker">{isArabic ? "مقارنة المنتجات" : "COMPARER"}</p>
      <div className="catalog-heading-row">
        <h1 className="section-title">{isArabic ? "مقارنة" : "Comparaison"}</h1>
        {products.length > 0 && (
          <button className="outline-button" type="button" onClick={comparison.clear}><Trash2 size={15} />{isArabic ? "مسح الكل" : "Tout supprimer"}</button>
        )}
      </div>
      {products.length ? (
        <div className="product-grid">{products.map((product) => <CatalogProductCard product={product} key={product.id} />)}</div>
      ) : (
        <p className="catalogue-empty">{isArabic ? "اختر حتى أربعة منتجات للمقارنة." : "Sélectionnez jusqu’à quatre produits à comparer."}</p>
      )}
    </main>
  );
}
