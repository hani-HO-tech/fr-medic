"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Sparkles } from "lucide-react";
import type { CatalogProduct } from "@/lib/catalog/types";
import { catalogPath } from "@/lib/catalog/paths";
import { brand } from "@/lib/config/brand";
import { useStoreLocale } from "@/lib/i18n/use-store-locale";

export default function CatalogProductCard({ product }: { product: CatalogProduct }) {
  const { locale } = useStoreLocale();
  const isArabic = locale === "ar";
  const productName = isArabic ? product.name_ar : product.name_fr;
  const image = product.images.find((item) => item.is_primary && item.url) ?? product.images.find((item) => item.url);
  const prices = product.product_type === "variable" && product.variants.length
    ? product.variants.map((variant) => variant.discounted_price ?? variant.regular_price)
    : [product.discounted_price ?? product.regular_price].filter((price): price is number => price !== null);
  const price = prices.length ? Math.min(...prices) : null;
  const isAvailable = product.product_type === "simple" ? product.available : product.variants.some((variant) => variant.available);
  const money = new Intl.NumberFormat(isArabic ? "ar-DZ" : "fr-DZ", { style: "currency", currency: brand.currency });

  return (
    <Link className="product-card" href={catalogPath("products", product.slug)}>
      <span className="product-image-wrap">
        {image?.url ? (
          <Image src={image.url} alt={isArabic ? image.alt_text_ar ?? productName : image.alt_text_fr ?? productName} fill sizes="(max-width: 680px) 50vw, 25vw" />
        ) : (
          <span className="product-image-placeholder"><Sparkles size={24} aria-hidden="true" /></span>
        )}
      </span>
      <span className="product-card-copy">
        {product.brand && <span className="product-brand">{isArabic ? product.brand.name_ar : product.brand.name_fr}</span>}
        <strong>{productName}</strong>
        {!isAvailable && <span className="product-unavailable">{isArabic ? "غير متوفر حالياً" : "Indisponible"}</span>}
        <span className="product-card-bottom">
          <span>{price === null ? "" : `${product.product_type === "variable" ? `${isArabic ? "ابتداءً من" : "Dès"} ` : ""}${money.format(price)}`}</span>
          {isArabic ? <ArrowDownRight size={15} aria-hidden="true" /> : <ArrowUpRight size={15} aria-hidden="true" />}
        </span>
      </span>
    </Link>
  );
}