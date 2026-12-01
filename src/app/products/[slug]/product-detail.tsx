"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ShoppingBag, Sparkles, Zap } from "lucide-react";
import type { CatalogProduct } from "@/lib/catalog/types";
import { catalogPath } from "@/lib/catalog/paths";
import { brand } from "@/lib/config/brand";
import { useStoreLocale } from "@/lib/i18n/use-store-locale";
import { useCart } from "@/lib/cart/store";
import { useWishlist } from "@/lib/wishlist/store";
import { useComparison } from "@/lib/comparison/store";

const labels = {
  fr: {
    home: "Accueil",
    variant: "Choisir une variante",
    details: "Description",
    ingredients: "Composition",
    usage: "Conseils d'utilisation",
    warnings: "Précautions",
    origin: "Pays d'origine",
    specifications: "Caractéristiques",
    addToCart: "Ajouter au panier",
    buyNow: "Acheter maintenant",
    added: "Ajouté au panier",
    chooseVariant: "Choisissez une variante pour continuer.",
    outOfStock: "Indisponible pour le moment.",
  },
  ar: {
    home: "الرئيسية",
    variant: "اختاري النوع",
    details: "الوصف",
    ingredients: "المكونات",
    usage: "طريقة الاستخدام",
    warnings: "تحذيرات السلامة",
    origin: "بلد المنشأ",
    specifications: "المواصفات",
    addToCart: "أضيفي إلى السلة",
    buyNow: "اشتري الآن",
    added: "تمت الإضافة إلى السلة",
    chooseVariant: "اختاري نوع المنتج للمتابعة.",
    outOfStock: "غير متوفر حالياً.",
  },
} as const;

export default function ProductDetail({ product }: { product: CatalogProduct }) {
  const { locale } = useStoreLocale();
  const cart = useCart();
  const wishlist = useWishlist();
  const comparison = useComparison();
  const router = useRouter();
  const isArabic = locale === "ar";
  const text = labels[locale];
  const [selectedVariantId, setSelectedVariantId] = useState(product.variants[0]?.id ?? "");
  const [selectedImageId, setSelectedImageId] = useState(product.images.find((image) => image.is_primary)?.id ?? product.images[0]?.id ?? "");
  const variant = product.variants.find((item) => item.id === selectedVariantId);
  const selectedImage = product.images.find((image) => image.id === selectedImageId && image.url) ?? product.images.find((image) => image.url);
  const price = variant?.discounted_price ?? variant?.regular_price ?? product.discounted_price ?? product.regular_price;
  const money = new Intl.NumberFormat(isArabic ? "ar-DZ" : "fr-DZ", { style: "currency", currency: brand.currency });
  const title = isArabic ? product.name_ar : product.name_fr;
  const needsVariant = product.product_type === "variable";
  const variantMissing = needsVariant && !variant;
  const isAvailable = product.product_type === "simple" ? product.available : Boolean(variant?.available);

  function addToCart(goToCart: boolean) {
    if (variantMissing || !isAvailable) return;
    cart.addItem(product.id, variant?.id ?? null);
    if (goToCart) router.push("/cart");
  }

  return (
    <main className="site-shell product-detail">
      <Link className="back-link" href={product.category ? catalogPath("categories", product.category.slug) : "/"}>
        {isArabic ? <ArrowRight size={15} aria-hidden="true" /> : <ArrowLeft size={15} aria-hidden="true" />}
        {product.category ? (isArabic ? product.category.name_ar : product.category.name_fr) : text.home}
      </Link>
      <div className="product-detail-grid">
        <div className="product-gallery">
          <div className="product-main-image">
            {selectedImage?.url ? <Image src={selectedImage.url} alt={isArabic ? selectedImage.alt_text_ar ?? title : selectedImage.alt_text_fr ?? title} fill sizes="(max-width: 680px) 100vw, 50vw" priority /> : <span className="product-image-placeholder"><Sparkles size={32} aria-hidden="true" /></span>}
          </div>
          {product.images.length > 1 && (
            <div className="product-thumbnails" aria-label={isArabic ? "صور المنتج" : "Images du produit"}>
              {product.images.filter((image) => image.url).map((image) => (
                <button className="product-thumbnail" key={image.id} type="button" aria-pressed={selectedImageId === image.id} onClick={() => setSelectedImageId(image.id)}>
                  <Image src={image.url!} alt={isArabic ? image.alt_text_ar ?? title : image.alt_text_fr ?? title} fill sizes="72px" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="product-information">
          {product.brand && <p className="product-brand">{isArabic ? product.brand.name_ar : product.brand.name_fr}</p>}
          <h1>{title}</h1>
          {(isArabic ? product.short_description_ar : product.short_description_fr) && <p className="product-summary">{isArabic ? product.short_description_ar : product.short_description_fr}</p>}
          {price !== null && <p className="product-detail-price">{money.format(price)}</p>}
          {product.variants.length > 0 && (
            <fieldset className="variant-picker">
              <legend>{text.variant}</legend>
              {product.variants.map((item) => {
                const itemPrice = item.discounted_price ?? item.regular_price;
                return (
                  <label className="variant-option" key={item.id}>
                    <input type="radio" name="product-variant" value={item.id} checked={selectedVariantId === item.id} disabled={!item.available} onChange={() => setSelectedVariantId(item.id)} />
                    <span>{isArabic ? item.name_ar : item.name_fr}</span>
                    <strong>{item.available ? money.format(itemPrice) : text.outOfStock}</strong>
                  </label>
                );
              })}
            </fieldset>
          )}
          <div className="product-purchase-actions">
            <button type="button" className="purchase-button purchase-button-primary" disabled={variantMissing || !isAvailable} onClick={() => addToCart(false)}>
              <ShoppingBag size={16} aria-hidden="true" />
              {text.addToCart}
            </button>
            <button type="button" className="purchase-button purchase-button-secondary" disabled={variantMissing || !isAvailable} onClick={() => addToCart(true)}>
              <Zap size={15} aria-hidden="true" />
              {text.buyNow}
            </button>
            {variantMissing && <p className="variant-required">{text.chooseVariant}</p>}
            {!variantMissing && !isAvailable && <p className="product-unavailable">{text.outOfStock}</p>}
          </div>
          <div className="product-preference-actions">
            <button type="button" aria-pressed={wishlist.ids.includes(product.id)} onClick={() => wishlist.toggle(product.id)}>
              {wishlist.ids.includes(product.id) ? (isArabic ? "إزالة من المفضلة" : "Retirer des favoris") : (isArabic ? "أضيفي إلى المفضلة" : "Ajouter aux favoris")}
            </button>
            <button type="button" aria-pressed={comparison.ids.includes(product.id)} onClick={() => comparison.toggle(product.id)}>
              {comparison.ids.includes(product.id) ? (isArabic ? "إزالة من المقارنة" : "Retirer de la comparaison") : (isArabic ? "أضيفي للمقارنة" : "Ajouter à la comparaison")}
            </button>
          </div>
          <div className="product-details-list">
            {(isArabic ? product.description_ar : product.description_fr) && <section><h2>{text.details}</h2><p>{isArabic ? product.description_ar : product.description_fr}</p></section>}
            {(isArabic ? product.ingredients_ar : product.ingredients_fr) && <section><h2>{text.ingredients}</h2><p>{isArabic ? product.ingredients_ar : product.ingredients_fr}</p></section>}
            {(isArabic ? product.usage_instructions_ar : product.usage_instructions_fr) && <section><h2>{text.usage}</h2><p>{isArabic ? product.usage_instructions_ar : product.usage_instructions_fr}</p></section>}
            {(isArabic ? product.safety_warnings_ar : product.safety_warnings_fr) && <section><h2>{text.warnings}</h2><p>{isArabic ? product.safety_warnings_ar : product.safety_warnings_fr}</p></section>}
            {product.country_of_origin && <section><h2>{text.origin}</h2><p>{product.country_of_origin}</p></section>}
            {Object.keys(product.technical_specifications).length > 0 && <section><h2>{text.specifications}</h2><dl>{Object.entries(product.technical_specifications).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{String(value)}</dd></div>)}</dl></section>}
          </div>
        </div>
      </div>
    </main>
  );
}