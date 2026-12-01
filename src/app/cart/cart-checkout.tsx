"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Minus, Plus, Trash2 } from "lucide-react";
import { useCart } from "@/lib/cart/store";
import { useStoreLocale } from "@/lib/i18n/use-store-locale";
import { brand } from "@/lib/config/brand";

interface LocationRow {
  id: string;
  code?: number;
  provider_code?: string;
  wilaya_id?: string;
  municipality_id?: string;
  name_fr: string;
  name_ar: string;
}

interface QuoteLine {
  productId: string;
  variantId: string | null;
  sku: string;
  productNameFr: string;
  productNameAr: string;
  variantNameFr: string | null;
  variantNameAr: string | null;
  quantity: number;
  regularUnitPrice: number | string;
  unitPrice: number | string;
  lineTotal: number | string;
  available: boolean;
}

interface CartQuote {
  items: QuoteLine[];
  subtotal: number | string;
}

interface SubmittedOrder {
  orderReference: string;
  itemSubtotal: number;
  shippingFeeEstimate: number | null;
  shippingFeeStatus: "UNCONFIRMED" | "ESTIMATE";
  status: "PENDING_CONFIRMATION";
  trackingToken: string;
  trackingUrl: string;
}

interface QuoteResult {
  itemsKey: string;
  status: "ready" | "error" | "unavailable";
  quote: CartQuote | null;
}

const labels = {
  fr: {
    title: "Votre panier",
    empty: "Votre panier est vide.",
    continue: "Continuer les achats",
    quantity: "Quantité",
    subtotal: "Sous-total produits",
    delivery: "Livraison",
    estimate: "Estimation à confirmer par le gestionnaire",
    awaitingFee: "Montant à confirmer par le gestionnaire avant acceptation définitive.",
    total: "Total produits",
    checkout: "Coordonnées de livraison",
    fullName: "Nom complet",
    phone: "Téléphone",
    email: "E-mail (facultatif)",
    wilaya: "Wilaya",
    municipality: "Commune",
    deliveryMethod: "Mode de livraison",
    home: "Livraison à domicile",
    office: "Retrait en bureau Yalidine",
    address: "Adresse détaillée",
    officeLocation: "Bureau de retrait",
    notes: "Note complémentaire (facultatif)",
    cod: "Paiement à la livraison",
    submit: "Confirmer la demande de commande",
    unavailable: "Les commandes ne sont pas encore disponibles. Les zones de livraison vérifiées ne sont pas configurées.",
    loadError: "Impossible de vérifier le prix et la disponibilité. Réessayez.",
    outOfStock: "Une quantité demandée n'est plus disponible.",
    orderError: "La commande n'a pas pu être créée. Vérifiez le panier et réessayez.",
    required: "Ce champ est obligatoire.",
    success: "Demande de commande reçue",
    reference: "Référence",
    privateTracking: "Lien privé de suivi",
    openTracking: "Suivre la commande",
    feeNotFinal: "Votre demande reste en attente. Aucun frais de livraison définitif ne sera facturé avant confirmation.",
    loading: "Vérification des prix et du stock…",
    selectPlaceholder: "Choisir…",
    unavailableCatalog: "Le panier ne peut pas être validé sans catalogue connecté.",
  },
  ar: {
    title: "سلة التسوق",
    empty: "سلة التسوق فارغة.",
    continue: "متابعة التسوق",
    quantity: "الكمية",
    subtotal: "المجموع الفرعي للمنتجات",
    delivery: "التوصيل",
    estimate: "تقدير بانتظار تأكيد المسؤول",
    awaitingFee: "يجب تأكيد المبلغ من المسؤول قبل قبول الطلب نهائياً.",
    total: "مجموع المنتجات",
    checkout: "معلومات التوصيل",
    fullName: "الاسم الكامل",
    phone: "رقم الهاتف",
    email: "البريد الإلكتروني (اختياري)",
    wilaya: "الولاية",
    municipality: "البلدية",
    deliveryMethod: "طريقة التوصيل",
    home: "التوصيل إلى المنزل",
    office: "الاستلام من مكتب ياليدين",
    address: "العنوان بالتفصيل",
    officeLocation: "مكتب الاستلام",
    notes: "ملاحظة إضافية (اختياري)",
    cod: "الدفع عند الاستلام",
    submit: "إرسال طلب الشراء",
    unavailable: "الطلبات غير متاحة حالياً. لم يتم إعداد مناطق توصيل مؤكدة.",
    loadError: "تعذر التحقق من السعر والتوفر. حاولي مجدداً.",
    outOfStock: "الكمية المطلوبة لم تعد متوفرة.",
    orderError: "تعذر إنشاء الطلب. تحققي من السلة وحاولي مجدداً.",
    required: "هذا الحقل مطلوب.",
    success: "تم استلام طلب الشراء",
    reference: "رقم الطلب",
    privateTracking: "رابط التتبع الخاص",
    openTracking: "تتبع الطلب",
    feeNotFinal: "طلبك قيد الانتظار. لن يتم اعتماد رسوم التوصيل النهائية قبل تأكيدها.",
    loading: "جارٍ التحقق من الأسعار والمخزون…",
    selectPlaceholder: "اختاري…",
    unavailableCatalog: "لا يمكن تأكيد السلة دون اتصال بالكتالوج.",
  },
} as const;

const orderTokenStorageKey = "fr-medic-pending-order-token-v1";

interface PendingOrderToken {
  fingerprint: string;
  token: string;
}

function parseQuote(value: unknown): CartQuote | null {
  if (!value || typeof value !== "object") return null;
  const quote = value as Partial<CartQuote>;
  if (!Array.isArray(quote.items) || typeof quote.subtotal !== "number" && typeof quote.subtotal !== "string") return null;
  return quote as CartQuote;
}

export default function CartCheckout() {
  const { locale } = useStoreLocale();
  const isArabic = locale === "ar";
  const text = labels[locale];
  const cart = useCart();
  const [quoteResult, setQuoteResult] = useState<QuoteResult>({ itemsKey: "", status: "ready", quote: null });
  const [wilayas, setWilayas] = useState<LocationRow[]>([]);
  const [municipalitiesResult, setMunicipalitiesResult] = useState<{ wilayaId: string; rows: LocationRow[] }>({ wilayaId: "", rows: [] });
  const [officesResult, setOfficesResult] = useState<{ municipalityId: string; rows: LocationRow[] }>({ municipalityId: "", rows: [] });
  const [selectedWilaya, setSelectedWilaya] = useState("");
  const [selectedMunicipality, setSelectedMunicipality] = useState("");
  const [selectedOffice, setSelectedOffice] = useState("");
  const [deliveryMethod, setDeliveryMethod] = useState<"HOME" | "YALIDINE_OFFICE">("HOME");
  const [order, setOrder] = useState<SubmittedOrder | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoadingLocations, setIsLoadingLocations] = useState(true);
  const itemsJson = JSON.stringify(cart.items);
  const quote = quoteResult.itemsKey === itemsJson ? quoteResult.quote : null;
  const quoteState = cart.items.length === 0
    ? "ready"
    : quoteResult.itemsKey === itemsJson
      ? quoteResult.status
      : "loading";
  const municipalities = municipalitiesResult.wilayaId === selectedWilaya ? municipalitiesResult.rows : [];
  const offices = officesResult.municipalityId === selectedMunicipality ? officesResult.rows : [];

  useEffect(() => {
    let active = true;
    if (cart.items.length === 0) {
      return () => { active = false; };
    }

    void fetch("/api/cart/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: itemsJson,
      cache: "no-store",
    }).then(async (response) => {
      if (!active) return;
      if (response.status === 503) {
        setQuoteResult({ itemsKey: itemsJson, status: "unavailable", quote: null });
        return;
      }
      if (!response.ok) throw new Error("quote-failed");
      const currentQuote = parseQuote(await response.json());
      if (!currentQuote) throw new Error("quote-invalid");
      setQuoteResult({ itemsKey: itemsJson, status: "ready", quote: currentQuote });
    }).catch(() => {
      if (active) setQuoteResult({ itemsKey: itemsJson, status: "error", quote: null });
    });

    return () => { active = false; };
  }, [cart.items.length, itemsJson]);

  useEffect(() => {
    let active = true;
    void fetch("/api/locations/wilayas", { cache: "no-store" }).then(async (response) => {
      if (!active) return;
      if (!response.ok) throw new Error("locations-unavailable");
      setWilayas(await response.json() as LocationRow[]);
    }).catch(() => {
      if (active) setWilayas([]);
    }).finally(() => {
      if (active) setIsLoadingLocations(false);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!selectedWilaya) return;
    let active = true;
    void fetch(`/api/locations/municipalities?wilayaId=${encodeURIComponent(selectedWilaya)}`, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("municipalities-unavailable");
        const rows = await response.json() as LocationRow[];
        if (active) setMunicipalitiesResult({ wilayaId: selectedWilaya, rows });
      })
      .catch(() => { if (active) setMunicipalitiesResult({ wilayaId: selectedWilaya, rows: [] }); });
    return () => { active = false; };
  }, [selectedWilaya]);

  useEffect(() => {
    if (deliveryMethod !== "YALIDINE_OFFICE" || !selectedMunicipality) return;
    let active = true;
    void fetch(`/api/locations/offices?municipalityId=${encodeURIComponent(selectedMunicipality)}`, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("offices-unavailable");
        const rows = await response.json() as LocationRow[];
        if (active) setOfficesResult({ municipalityId: selectedMunicipality, rows });
      })
      .catch(() => { if (active) setOfficesResult({ municipalityId: selectedMunicipality, rows: [] }); });
    return () => { active = false; };
  }, [deliveryMethod, selectedMunicipality]);

  const cartCount = cart.itemCount;
  const unavailableLine = quote?.items.some((item) => !item.available) ?? false;
  const money = new Intl.NumberFormat(isArabic ? "ar-DZ" : "fr-DZ", { style: "currency", currency: brand.currency });
  const localeName = (row: LocationRow) => isArabic ? row.name_ar : row.name_fr;
  const canSubmit = quoteState === "ready"
    && Boolean(quote)
    && !unavailableLine
    && wilayas.length > 0
    && Boolean(selectedWilaya && selectedMunicipality)
    && (deliveryMethod === "HOME" || Boolean(selectedOffice))
    && !submitting;

  async function submitOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setErrorMessage("");

    const formData = new FormData(event.currentTarget);
    const requestBody = {
      items: cart.items,
      fullName: formData.get("fullName"),
      primaryPhone: formData.get("primaryPhone"),
      email: formData.get("email") || "",
      wilayaId: selectedWilaya,
      municipalityId: selectedMunicipality,
      deliveryMethod,
      pickupLocationId: deliveryMethod === "YALIDINE_OFFICE" ? selectedOffice : null,
      detailedAddress: deliveryMethod === "HOME" ? formData.get("detailedAddress") : null,
      customerNotes: formData.get("customerNotes") || null,
    };
    const fingerprint = JSON.stringify(requestBody);
    let pendingToken: PendingOrderToken | null = null;
    try {
      pendingToken = JSON.parse(sessionStorage.getItem(orderTokenStorageKey) ?? "null") as PendingOrderToken | null;
    } catch {
      pendingToken = null;
    }

    if (!pendingToken || pendingToken.fingerprint !== fingerprint || !/^[A-Za-z0-9_-]{43}$/.test(pendingToken.token)) {
      const bytes = crypto.getRandomValues(new Uint8Array(32));
      pendingToken = {
        fingerprint,
        token: btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", ""),
      };
      sessionStorage.setItem(orderTokenStorageKey, JSON.stringify(pendingToken));
    }

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...requestBody, trackingToken: pendingToken.token }),
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error === "CART_OR_CHECKOUT_INVALID" ? text.outOfStock : text.orderError);

      setOrder(result as SubmittedOrder);
      cart.clearCart();
      sessionStorage.removeItem(orderTokenStorageKey);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : text.orderError);
    } finally {
      setSubmitting(false);
    }
  }

  if (order) {
    return (
      <main className="site-shell cart-page">
        <section className="order-success">
          <p className="section-kicker">{text.cod}</p>
          <h1 className="section-title">{text.success}</h1>
          <p>{text.reference}: <strong>{order.orderReference}</strong></p>
          <p>{text.feeNotFinal}</p>
          {order.shippingFeeStatus === "ESTIMATE" && order.shippingFeeEstimate !== null && (
            <p>{text.estimate}: <strong>{money.format(order.shippingFeeEstimate)}</strong></p>
          )}
          <Link className="hero-link" href={order.trackingUrl}>{text.openTracking}</Link>
          <label className="tracking-url-label">
            {text.privateTracking}
            <input readOnly value={order.trackingUrl} onFocus={(event) => event.currentTarget.select()} />
          </label>
        </section>
      </main>
    );
  }

  return (
    <main className="site-shell cart-page">
      <Link className="back-link" href="/">
        {isArabic ? <ArrowRight size={15} aria-hidden="true" /> : <ArrowLeft size={15} aria-hidden="true" />}
        {text.continue}
      </Link>
      <h1 className="section-title cart-title">{text.title}</h1>
      {cartCount === 0 ? (
        <p className="catalogue-empty">{text.empty}</p>
      ) : (
        <div className="cart-layout">
          <section className="cart-lines" aria-label={text.title}>
            {quoteState === "loading" && <p className="catalogue-empty">{text.loading}</p>}
            {quoteState === "error" && <p className="catalogue-empty cart-error">{text.loadError}</p>}
            {quoteState === "unavailable" && <p className="catalogue-empty cart-error">{text.unavailableCatalog}</p>}
            {quote?.items.map((item) => (
              <article className="cart-line" key={`${item.productId}:${item.variantId ?? "simple"}`}>
                <div className="cart-line-info">
                  <strong>{isArabic ? item.productNameAr : item.productNameFr}</strong>
                  {(item.variantNameFr || item.variantNameAr) && <span>{isArabic ? item.variantNameAr : item.variantNameFr}</span>}
                  <span>{item.sku}</span>
                  {!item.available && <span className="cart-error">{text.outOfStock}</span>}
                </div>
                <div className="cart-line-controls">
                  <div className="quantity-control" aria-label={text.quantity}>
                    <button type="button" title={text.quantity} aria-label={`${text.quantity} -`} disabled={item.quantity <= 1} onClick={() => cart.setQuantity(item.productId, item.variantId, item.quantity - 1)}><Minus size={13} /></button>
                    <span>{item.quantity}</span>
                    <button type="button" title={text.quantity} aria-label={`${text.quantity} +`} onClick={() => cart.setQuantity(item.productId, item.variantId, item.quantity + 1)}><Plus size={13} /></button>
                  </div>
                  <strong>{money.format(Number(item.lineTotal))}</strong>
                  <button className="remove-cart-item" type="button" title={isArabic ? "إزالة المنتج" : "Retirer le produit"} aria-label={isArabic ? "إزالة المنتج" : "Retirer le produit"} onClick={() => cart.removeItem(item.productId, item.variantId)}><Trash2 size={16} /></button>
                </div>
              </article>
            ))}
          </section>

          <aside className="checkout-panel">
            <h2>{text.checkout}</h2>
            <div className="cart-totals">
              <div><span>{text.subtotal}</span><strong>{quote ? money.format(Number(quote.subtotal)) : "—"}</strong></div>
              <div><span>{text.delivery}</span><strong>{text.awaitingFee}</strong></div>
              <div className="cart-total"><span>{text.total}</span><strong>{quote ? money.format(Number(quote.subtotal)) : "—"}</strong></div>
              <p>{text.cod}</p>
            </div>

            {isLoadingLocations || wilayas.length === 0 ? (
              <p className="catalogue-empty cart-error">{text.unavailable}</p>
            ) : (
              <form className="checkout-form" onSubmit={submitOrder}>
                <label>{text.fullName}<input name="fullName" autoComplete="name" required minLength={2} maxLength={160} /></label>
                <label>{text.phone}<input name="primaryPhone" type="tel" autoComplete="tel" required pattern="(?:\+213[567][0-9]{8}|0[567][0-9]{8})" /></label>
                <label>{text.email}<input name="email" type="email" autoComplete="email" maxLength={254} /></label>
                <label>{text.wilaya}
                  <select value={selectedWilaya} onChange={(event) => { setSelectedWilaya(event.target.value); setSelectedMunicipality(""); setSelectedOffice(""); }} required>
                    <option value="">{text.selectPlaceholder}</option>
                    {wilayas.map((wilaya) => <option value={wilaya.id} key={wilaya.id}>{localeName(wilaya)}</option>)}
                  </select>
                </label>
                <label>{text.municipality}
                  <select value={selectedMunicipality} onChange={(event) => { setSelectedMunicipality(event.target.value); setSelectedOffice(""); }} required disabled={!selectedWilaya}>
                    <option value="">{text.selectPlaceholder}</option>
                    {municipalities.map((municipality) => <option value={municipality.id} key={municipality.id}>{localeName(municipality)}</option>)}
                  </select>
                </label>
                <fieldset>
                  <legend>{text.deliveryMethod}</legend>
                  <label className="delivery-choice"><input type="radio" name="deliveryMethod" checked={deliveryMethod === "HOME"} onChange={() => setDeliveryMethod("HOME")} />{text.home}</label>
                  <label className="delivery-choice"><input type="radio" name="deliveryMethod" checked={deliveryMethod === "YALIDINE_OFFICE"} onChange={() => setDeliveryMethod("YALIDINE_OFFICE")} />{text.office}</label>
                </fieldset>
                {deliveryMethod === "HOME" ? (
                  <label>{text.address}<textarea name="detailedAddress" required minLength={5} maxLength={500} rows={3} /></label>
                ) : (
                  <label>{text.officeLocation}
                    <select value={selectedOffice} onChange={(event) => setSelectedOffice(event.target.value)} required disabled={!selectedMunicipality}>
                      <option value="">{text.selectPlaceholder}</option>
                      {offices.map((office) => <option value={office.id} key={office.id}>{localeName(office)}</option>)}
                    </select>
                  </label>
                )}
                <label>{text.notes}<textarea name="customerNotes" maxLength={1000} rows={2} /></label>
                {errorMessage && <p className="form-error" role="alert">{errorMessage}</p>}
                <button className="purchase-button purchase-button-primary checkout-submit" type="submit" disabled={!canSubmit}>
                  {submitting ? text.loading : text.submit}
                </button>
              </form>
            )}
          </aside>
        </div>
      )}
    </main>
  );
}