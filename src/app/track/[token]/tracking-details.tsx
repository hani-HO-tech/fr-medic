"use client";

import { useStoreLocale } from "@/lib/i18n/use-store-locale";
import type { PublicOrderTracking } from "@/lib/orders/tracking";
import { brand } from "@/lib/config/brand";

const statusNames = {
  fr: {
    NEW: "Nouvelle demande",
    PENDING_CONFIRMATION: "En attente de confirmation",
    CONFIRMED: "Commande confirmée",
    READY_TO_SHIP: "En préparation",
    SENT_TO_YALIDINE: "Remise au transporteur",
    IN_DELIVERY: "En livraison",
    DELIVERED: "Livrée",
    DELIVERY_FAILED: "Livraison non aboutie",
    CANCELLED: "Annulée",
    RETURNED: "Retournée",
    order: "Commande",
    subtotal: "Sous-total produits",
    estimate: "Estimation livraison (à confirmer)",
    finalFee: "Frais de livraison confirmés",
    total: "Total confirmé",
    pendingFee: "Le montant final de livraison reste à confirmer par le gestionnaire.",
  },
  ar: {
    NEW: "طلب جديد",
    PENDING_CONFIRMATION: "بانتظار التأكيد",
    CONFIRMED: "تم تأكيد الطلب",
    READY_TO_SHIP: "قيد التحضير",
    SENT_TO_YALIDINE: "تم تسليمها لشركة التوصيل",
    IN_DELIVERY: "قيد التوصيل",
    DELIVERED: "تم التسليم",
    DELIVERY_FAILED: "تعذر التوصيل",
    CANCELLED: "ملغى",
    RETURNED: "مرتجع",
    order: "الطلب",
    subtotal: "مجموع المنتجات",
    estimate: "تقدير التوصيل (بانتظار التأكيد)",
    finalFee: "رسوم التوصيل المؤكدة",
    total: "المجموع المؤكد",
    pendingFee: "المبلغ النهائي للتوصيل بانتظار تأكيد المسؤول.",
  },
} as const;

export default function TrackingDetails({ order }: { order: PublicOrderTracking }) {
  const { locale } = useStoreLocale();
  const text = statusNames[locale];
  const isArabic = locale === "ar";
  const money = new Intl.NumberFormat(isArabic ? "ar-DZ" : "fr-DZ", { style: "currency", currency: brand.currency });

  return (
    <main className="site-shell tracking-page">
      <p className="section-kicker">{text.order}</p>
      <h1 className="section-title">{order.orderReference}</h1>
      <ol className="tracking-events">
        {order.events.map((event, index) => (
          <li key={`${event.status}-${event.createdAt}-${index}`}>
            <span className="tracking-status-dot" aria-hidden="true" />
            <strong>{text[event.status as keyof typeof text] ?? event.status}</strong>
            <time dateTime={event.createdAt}>{new Intl.DateTimeFormat(isArabic ? "ar-DZ" : "fr-DZ", { dateStyle: "medium", timeStyle: "short" }).format(new Date(event.createdAt))}</time>
          </li>
        ))}
      </ol>
      <section className="tracking-summary">
        <h2>{isArabic ? "تفاصيل الطلب" : "Détail de la commande"}</h2>
        {order.items.map((item, index) => (
          <div className="tracking-item" key={`${item.nameFr}-${index}`}>
            <span>{isArabic ? item.nameAr : item.nameFr}{item.variantNameFr ? ` · ${isArabic ? item.variantNameAr : item.variantNameFr}` : ""} × {item.quantity}</span>
            <strong>{money.format(item.lineTotal)}</strong>
          </div>
        ))}
        <div className="tracking-total"><span>{text.subtotal}</span><strong>{money.format(order.itemSubtotal)}</strong></div>
        {order.shippingFeeStatus === "ESTIMATE" && order.shippingFeeEstimate !== null && <div className="tracking-total"><span>{text.estimate}</span><strong>{money.format(order.shippingFeeEstimate)}</strong></div>}
        {order.shippingFeeStatus === "CONFIRMED" && order.shippingFeeConfirmed !== null && <div className="tracking-total"><span>{text.finalFee}</span><strong>{money.format(order.shippingFeeConfirmed)}</strong></div>}
        {order.totalAmount !== null && <div className="tracking-total"><span>{text.total}</span><strong>{money.format(order.totalAmount)}</strong></div>}
        {order.shippingFeeStatus !== "CONFIRMED" && <p className="catalogue-empty">{text.pendingFee}</p>}
      </section>
    </main>
  );
}