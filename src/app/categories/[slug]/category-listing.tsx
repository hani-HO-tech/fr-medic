"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { CatalogCategory, CatalogProduct } from "@/lib/catalog/types";
import { useStoreLocale } from "@/lib/i18n/use-store-locale";
import CatalogProductCard from "@/app/catalog/product-card";

export default function CategoryListing({
  category,
  products,
}: {
  category: CatalogCategory;
  products: CatalogProduct[];
}) {
  const { locale } = useStoreLocale();
  const isArabic = locale === "ar";

  return (
    <main className="site-shell category-page">
      <Link className="back-link" href="/">
        {isArabic ? <ArrowRight size={15} aria-hidden="true" /> : <ArrowLeft size={15} aria-hidden="true" />}
        {isArabic ? "الرئيسية" : "Accueil"}
      </Link>
      <p className="section-kicker">{isArabic ? "اكتشفي ما يناسبك" : "TROUVER SON UNIVERS"}</p>
      <h1 className="section-title category-page-title">{isArabic ? category.name_ar : category.name_fr}</h1>
      {products.length ? (
        <div className="product-grid">
          {products.map((product) => <CatalogProductCard product={product} key={product.id} />)}
        </div>
      ) : (
        <p className="catalogue-empty">{isArabic ? "لا توجد منتجات منشورة في هذا القسم حالياً." : "Aucun produit publié dans cet univers pour le moment."}</p>
      )}
    </main>
  );
}