"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Baby, Heart, Leaf, Search, ShoppingBag, Sparkles, Stethoscope } from "lucide-react";
import { brand, type StoreLocale } from "@/lib/config/brand";
import type { CatalogCategory, CatalogProduct, PublicCatalog } from "@/lib/catalog/types";
import { useStoreLocale } from "@/lib/i18n/use-store-locale";
import { useCart } from "@/lib/cart/store";
import CatalogProductCard from "@/app/catalog/product-card";
import { catalogPath } from "@/lib/catalog/paths";

interface StorefrontProps {
  catalog: PublicCatalog;
}

const messages = {
  fr: {
    announcement: "UN NOUVEL UNIVERS DE SOIN SE PRÉPARE",
    navCategories: "Nos univers",
    navDiscover: "La maison",
    search: "Rechercher un univers",
    searchEmpty: "Aucun univers trouvé.",
    searchProducts: "Produits",
    searchCategories: "Univers",
    searchBrands: "Marques",
    cart: "Panier",
    eyebrow: "PARAPHARMACIE · SOIN · BEAUTÉ",
    headline: "Le soin, dans toute sa simplicité.",
    intro: "Un regard attentif sur les essentiels de la parapharmacie, de la beauté et du bien-être.",
    explore: "Explorer les univers",
    imageCaption: "Prendre soin, simplement",
    categoriesKicker: "TROUVER SON UNIVERS",
    categoriesTitle: "Des essentiels, à votre façon.",
    categoriesNote: "Parcourez les catégories FR MEDIC. Le catalogue détaillé arrive prochainement.",
    catalogueTitle: "Le catalogue se prépare.",
    catalogueText: "Les produits seront présentés ici après validation de leurs informations et de leur disponibilité.",
    maisonKicker: "BIENVENUE CHEZ FR MEDIC",
    maisonTitle: "Une attention particulière portée à chaque détail.",
    maisonText: "La boutique est en préparation. Les informations produits, les prix et les services seront publiés après vérification.",
    footerTagline: "Parapharmacie · Soin · Beauté",
    footerExplore: "Univers",
    footerTop: "Retour en haut",
    copyright: "© FR MEDIC. Tous droits réservés.",
    categories: ["Soin de la peau", "Soin des cheveux", "Corps & hygiène", "Cosmétiques & maquillage", "Compléments alimentaires", "Maman & bébé", "Matériel médical", "Hygiène bucco-dentaire", "Lunettes médicales", "Chaussures médicales", "Autres univers"],
    productsKicker: "LA SÉLECTION FR MEDIC",
    productsTitle: "À découvrir",
    productsEmpty: "Les produits apparaîtront ici après vérification des informations et des disponibilités.",
    viewProduct: "Découvrir",
    startingAt: "À partir de",
    brandsKicker: "LES MARQUES",
    brandsTitle: "Des marques à découvrir",
    unavailable: "Le catalogue est momentanément indisponible. Réessayez plus tard.",
    addToCart: "Ajouter au panier",
    buyNow: "Acheter maintenant",
    added: "Ajouté au panier",
  },
  ar: {
    announcement: "عالم جديد من العناية قيد التحضير",
    navCategories: "اكتشفي أقسامنا",
    navDiscover: "عن المتجر",
    search: "ابحثي في الأقسام",
    searchEmpty: "لم يتم العثور على قسم.",
    searchProducts: "المنتجات",
    searchCategories: "الأقسام",
    searchBrands: "العلامات التجارية",
    cart: "السلة",
    eyebrow: "شبه صيدلية · عناية · جمال",
    headline: "عناية، بكل بساطة.",
    intro: "اهتمام بالتفاصيل الأساسية في عالم شبه الصيدلة والجمال والعافية.",
    explore: "اكتشفي الأقسام",
    imageCaption: "عناية بكل بساطة",
    categoriesKicker: "اكتشفي ما يناسبك",
    categoriesTitle: "أساسيات العناية، بطريقتك.",
    categoriesNote: "تصفحي أقسام FR MEDIC. الكتالوج التفصيلي قيد الإعداد.",
    catalogueTitle: "الكتالوج قيد التحضير.",
    catalogueText: "ستُعرض المنتجات هنا بعد التحقق من معلوماتها وتوفرها.",
    maisonKicker: "مرحباً بك في FR MEDIC",
    maisonTitle: "اهتمام خاص بكل التفاصيل.",
    maisonText: "المتجر قيد الإعداد. ستُنشر معلومات المنتجات والأسعار والخدمات بعد التحقق منها.",
    footerTagline: "شبه صيدلية · عناية · جمال",
    footerExplore: "الأقسام",
    footerTop: "العودة إلى الأعلى",
    copyright: "© FR MEDIC. جميع الحقوق محفوظة.",
    categories: ["العناية بالبشرة", "العناية بالشعر", "العناية بالجسم والنظافة الشخصية", "مستحضرات التجميل والمكياج", "المكملات الغذائية والصحية", "الأم والطفل", "الأجهزة والمستلزمات الطبية", "العناية بالفم والأسنان", "النظارات الطبية", "الأحذية الطبية", "فئات إضافية"],
    productsKicker: "اختيارات FR MEDIC",
    productsTitle: "اكتشفي منتجاتنا",
    productsEmpty: "ستظهر المنتجات هنا بعد التحقق من معلوماتها وتوفرها.",
    viewProduct: "اكتشفي المنتج",
    startingAt: "ابتداءً من",
    brandsKicker: "العلامات التجارية",
    brandsTitle: "علامات تجارية لاكتشافها",
    unavailable: "الكتالوج غير متاح مؤقتاً. يرجى المحاولة لاحقاً.",
    addToCart: "أضيفي إلى السلة",
    buyNow: "اشتري الآن",
    added: "تمت الإضافة إلى السلة",
  },
} as const;

const categorySearchTerms: Record<string, string> = {
  "soin-de-la-peau": "skincare peau البشرة visage",
  "soin-des-cheveux": "hair cheveux شعر capillaire",
  "corps-hygiene": "body corps hygiène جسم نظافة",
  "cosmetiques-maquillage": "cosmetics makeup maquillage تجميل مكياج",
  "complements-alimentaires": "supplements compléments nutrition مكملات",
  "maman-bebe": "mother baby maman bébé mère أم طفل",
  "materiel-medical": "medical device matériel médical جهاز طبي",
  "hygiene-bucco-dentaire": "oral care bouche dentaire فم أسنان",
  "lunettes-medicales": "glasses lunettes نظارات",
  "chaussures-medicales": "shoes chaussures حذاء أحذية",
  "autres-univers": "other additional autres أخرى إضافية",
};

const categoryIcons = [Heart, Sparkles, Leaf, Sparkles, Leaf, Baby, Stethoscope, Sparkles, Heart, Leaf, ArrowDownRight];
const fallbackCategories: CatalogCategory[] = messages.fr.categories.map((name_fr, index) => ({
  id: `initial-${index}`,
  parent_id: null,
  name_fr,
  name_ar: messages.ar.categories[index],
  slug: ["soin-de-la-peau", "soin-des-cheveux", "corps-hygiene", "cosmetiques-maquillage", "complements-alimentaires", "maman-bebe", "materiel-medical", "hygiene-bucco-dentaire", "lunettes-medicales", "chaussures-medicales", "autres-univers"][index],
  image_url: null,
  sort_order: (index + 1) * 10,
}));

export default function Storefront({ catalog }: StorefrontProps) {
  const { locale, setLocale } = useStoreLocale();
  const cart = useCart();
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const text = messages[locale];
  const isArabic = locale === "ar";

  function changeLocale(nextLocale: StoreLocale) {
    setLocale(nextLocale);
    setQuery("");
    setSearchOpen(false);
  }

  const categories = catalog.status === "unconfigured" ? fallbackCategories : catalog.categories;
  const filteredCategories = categories.filter((category) => {
    const searchable = `${category.name_fr} ${category.name_ar} ${category.slug} ${categorySearchTerms[category.slug] ?? ""}`;
    return searchable.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
  });
  const filteredProducts = catalog.products.filter((product) => {
    const searchable = `${product.name_fr} ${product.name_ar} ${product.brand?.name_fr ?? ""} ${product.brand?.name_ar ?? ""} ${product.category?.name_fr ?? ""} ${product.category?.name_ar ?? ""}`;
    return searchable.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
  });
  const filteredBrands = catalog.brands.filter((item) => `${item.name_fr} ${item.name_ar}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const featuredProducts = catalog.products.filter((product) => product.is_featured).slice(0, 4);
  const productsToShow = featuredProducts.length ? featuredProducts : catalog.products.slice(0, 4);
  const money = new Intl.NumberFormat(isArabic ? "ar-DZ" : "fr-DZ", { style: "currency", currency: brand.currency });

  function chooseCategory(slug: string) {
    setQuery("");
    setSearchOpen(false);
    document.getElementById(`category-${slug}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function chooseBrand(id: string) {
    setQuery("");
    setSearchOpen(false);
    document.getElementById(`brand-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function productPrice(product: CatalogProduct) {
    const prices = product.product_type === "variable" && product.variants.length
      ? product.variants.map((variant) => variant.discounted_price ?? variant.regular_price)
      : [product.discounted_price ?? product.regular_price].filter((price): price is number => price !== null);
    if (!prices.length) return null;
    const minimum = Math.min(...prices);
    return `${product.product_type === "variable" ? `${text.startingAt} ` : ""}${money.format(minimum)}`;
  }

  return (
    <>
      <div className="announcement">{text.announcement}</div>
      <header className="header">
        <div className="site-shell header-main">
          <a className="wordmark" href="#top" aria-label={`${brand.name} — ${text.footerTop}`}>
            <span className="brand-mark" aria-hidden="true">+</span>
            <span className="wordmark-name">{brand.name}</span>
          </a>
          <nav className="primary-nav" aria-label={isArabic ? "التنقل الرئيسي" : "Navigation principale"}>
            <a href="#categories">{text.navCategories}</a>
            <a href="#maison">{text.navDiscover}</a>
          </nav>
          <div className="header-actions">
            <div className="search-wrap">
              <form className="search-form" role="search" onSubmit={(event) => {
                event.preventDefault();
                if (filteredProducts[0]) window.location.assign(catalogPath("products", filteredProducts[0].slug));
                else if (filteredCategories[0]) chooseCategory(filteredCategories[0].slug);
              }}>
                <Search size={16} aria-hidden="true" />
                <input
                  aria-label={text.search}
                  autoComplete="off"
                  onBlur={() => window.setTimeout(() => setSearchOpen(false), 120)}
                  onChange={(event) => { setQuery(event.target.value); setSearchOpen(true); }}
                  onFocus={() => setSearchOpen(true)}
                  placeholder={text.search}
                  value={query}
                />
              </form>
              {searchOpen && query.trim() && (
                <div className="search-results" role="listbox" aria-label={text.search}>
                  {filteredProducts.length > 0 && <p className="search-group-label">{text.searchProducts}</p>}
                  {filteredProducts.slice(0, 3).map((product) => {
                    const image = product.images.find((item) => item.is_primary && item.url) ?? product.images.find((item) => item.url);
                    return (
                      <a className="search-result" href={catalogPath("products", product.slug)} key={`product-${product.id}`} onMouseDown={(event) => event.preventDefault()} role="option" aria-selected="false">
                        <span className="search-result-main">
                          <span className="search-result-thumb">
                            {image?.url && <Image src={image.url} alt="" fill sizes="36px" />}
                          </span>
                          <span>{isArabic ? product.name_ar : product.name_fr}</span>
                        </span>
                        <span>{productPrice(product)}</span>
                      </a>
                    );
                  })}
                  {filteredCategories.length > 0 && <p className="search-group-label">{text.searchCategories}</p>}
                  {filteredCategories.slice(0, 4).map((category) => (
                    <a className="search-result" href={catalog.status === "ready" ? catalogPath("categories", category.slug) : "#catalogue"} key={`category-${category.id}`} onMouseDown={(event) => event.preventDefault()} onClick={() => chooseCategory(category.slug)} role="option" aria-selected="false">
                      <span className="search-result-main">
                        <span className="search-result-thumb">
                          {category.image_url && <Image src={category.image_url} alt="" fill sizes="36px" />}
                        </span>
                        <span>{isArabic ? category.name_ar : category.name_fr}</span>
                      </span>
                      {isArabic ? <ArrowDownRight size={14} /> : <ArrowUpRight size={14} />}
                    </a>
                  ))}
                  {filteredBrands.length > 0 && <p className="search-group-label">{text.searchBrands}</p>}
                  {filteredBrands.slice(0, 3).map((item) => (
                    <button className="search-result" key={`brand-${item.id}`} onMouseDown={(event) => event.preventDefault()} onClick={() => chooseBrand(item.id)} role="option" aria-selected="false" type="button">
                      <span>{isArabic ? item.name_ar : item.name_fr}</span>
                      <span>{text.searchBrands}</span>
                    </button>
                  ))}
                  {!filteredProducts.length && !filteredCategories.length && !filteredBrands.length && <p className="search-empty">{text.searchEmpty}</p>}
                </div>
              )}
            </div>
            <div className="locale-switch" role="group" aria-label={isArabic ? "اللغة" : "Langue"}>
              <button type="button" aria-pressed={locale === "fr"} onClick={() => changeLocale("fr")}>FR</button>
              <button type="button" aria-pressed={locale === "ar"} onClick={() => changeLocale("ar")}>ع</button>
            </div>
            <Link className="cart-link" href="/cart" aria-label={`${text.cart} (${cart.itemCount})`} title={text.cart}>
              <ShoppingBag size={18} aria-hidden="true" />
              {cart.itemCount > 0 && <span className="cart-count">{cart.itemCount}</span>}
            </Link>
          </div>
        </div>
      </header>

      <main id="top">
        <section className="site-shell hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow">{text.eyebrow}</p>
            <h1 id="hero-title">{text.headline}</h1>
            <p className="hero-intro">{text.intro}</p>
            <a className="hero-link" href="#categories">
              <span>{text.explore}</span>
              {isArabic ? <ArrowDownRight size={16} aria-hidden="true" /> : <ArrowUpRight size={16} aria-hidden="true" />}
            </a>
          </div>
          <div className="hero-image-wrap">
            <Image className="hero-image" src="https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=1500&q=85" alt={isArabic ? "منتجات للعناية بالبشرة على سطح طبيعي" : "Soins pour la peau présentés sur une surface naturelle"} fill priority sizes="(max-width: 680px) 100vw, 55vw" />
            <span className="image-caption">{text.imageCaption}</span>
            <span className="image-index" aria-hidden="true">01 — 01</span>
          </div>
        </section>

        <section className="site-shell section" id="categories" aria-labelledby="categories-title">
          <div className="section-heading">
            <div>
              <p className="section-kicker">{text.categoriesKicker}</p>
              <h2 className="section-title" id="categories-title">{text.categoriesTitle}</h2>
            </div>
            <p className="section-note">{text.categoriesNote}</p>
          </div>
          <div className="category-grid">
            {filteredCategories.length ? filteredCategories.map((category, index) => {
              const Icon = categoryIcons[index % categoryIcons.length];
              return (
                <a className="category-card" href={catalog.status === "ready" ? catalogPath("categories", category.slug) : "#catalogue"} id={`category-${category.slug}`} key={category.id}>
                  {category.image_url ? (
                    <span className="category-image"><Image src={category.image_url} alt="" fill sizes="(max-width: 680px) 50vw, 25vw" /></span>
                  ) : <span className="category-icon"><Icon size={17} strokeWidth={1.6} aria-hidden="true" /></span>}
                  <span className="category-card-label">
                    <span>{isArabic ? category.name_ar : category.name_fr}</span>
                    {isArabic ? <ArrowDownRight size={15} aria-hidden="true" /> : <ArrowUpRight size={15} aria-hidden="true" />}
                  </span>
                </a>
              );
            }) : <p className="category-empty">{text.searchEmpty}</p>}
          </div>
          <div className={`catalogue-note ${catalog.status === "unavailable" ? "catalogue-note-error" : ""}`} id="catalogue">
            <strong>{catalog.status === "unavailable" ? text.unavailable : text.catalogueTitle}</strong>
            <span>{catalog.status === "unavailable" ? "" : text.catalogueText}</span>
          </div>
        </section>

        {productsToShow.length > 0 && (
          <section className="site-shell section" id="products" aria-labelledby="products-title">
            <div className="section-heading">
              <div>
                <p className="section-kicker">{text.productsKicker}</p>
                <h2 className="section-title" id="products-title">{text.productsTitle}</h2>
              </div>
            </div>
            <div className="product-grid">
              {productsToShow.map((product) => <CatalogProductCard product={product} key={product.id} />)}
            </div>
          </section>
        )}

        {catalog.brands.length > 0 && (
          <section className="site-shell brand-section" aria-labelledby="brands-title">
            <div>
              <p className="section-kicker">{text.brandsKicker}</p>
              <h2 className="section-title" id="brands-title">{text.brandsTitle}</h2>
            </div>
            <div className="brand-list">
              {catalog.brands.map((item) => (
                <button className="brand-item" id={`brand-${item.id}`} key={item.id} onClick={() => chooseBrand(item.id)} type="button">
                  {item.logo_url ? <Image src={item.logo_url} alt="" width={42} height={42} /> : <span aria-hidden="true">{(isArabic ? item.name_ar : item.name_fr).slice(0, 1)}</span>}
                  <strong>{isArabic ? item.name_ar : item.name_fr}</strong>
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="site-shell editorial-band" id="maison" aria-labelledby="maison-title">
          <div className="editorial-copy">
            <p className="section-kicker">{text.maisonKicker}</p>
            <h2 className="section-title" id="maison-title">{text.maisonTitle}</h2>
            <p>{text.maisonText}</p>
          </div>
          <div className="editorial-aside" aria-hidden="true"><span className="editorial-symbol">FR</span></div>
        </section>
      </main>

      <footer className="footer">
        <div className="site-shell footer-main">
          <div className="footer-brand"><strong>{brand.name}</strong><span>{text.footerTagline}</span></div>
          <nav className="footer-links" aria-label={isArabic ? "روابط التذييل" : "Liens de pied de page"}>
            <a href="#categories">{text.footerExplore}</a>
            <a href="#top">{text.footerTop}</a>
          </nav>
        </div>
        <div className="site-shell footer-legal"><span>{text.copyright}</span><span>DZD · Algérie</span></div>
      </footer>
    </>
  );
}