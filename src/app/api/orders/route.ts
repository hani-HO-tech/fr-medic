import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getCheckoutSupabaseClient } from "@/lib/supabase/admin";
import { checkoutSchema } from "@/lib/orders/schemas";

export const dynamic = "force-dynamic";

const privateHeaders = {
  "Cache-Control": "no-store, private",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const requestUrl = new URL(request.url);
    const allowedOrigins = new Set([requestUrl.origin]);
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    const protocol = request.headers.get("x-forwarded-proto") ?? requestUrl.protocol.slice(0, -1);
    if (host) allowedOrigins.add(`${protocol}://${host}`);
    return allowedOrigins.has(new URL(origin).origin);
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 403, headers: privateHeaders });
  if (Number(request.headers.get("content-length") ?? 0) > 32768) {
    return NextResponse.json({ error: "REQUEST_TOO_LARGE" }, { status: 413, headers: privateHeaders });
  }

  const supabase = getCheckoutSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "CHECKOUT_UNAVAILABLE" }, { status: 503, headers: privateHeaders });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400, headers: privateHeaders });
  }

  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "INVALID_CHECKOUT" }, { status: 400, headers: privateHeaders });

  const { trackingToken } = parsed.data;
  const trackingHash = createHash("sha256").update(trackingToken, "utf8").digest("hex");
  const orderReference = `FR-${Date.now().toString(36).toUpperCase()}-${randomBytes(5).toString("hex").toUpperCase()}`;
  const checkout = parsed.data;

  const { data, error } = await supabase.rpc("create_guest_order", {
    p_order_reference: orderReference,
    p_tracking_token_hash: trackingHash,
    p_full_name: checkout.fullName,
    p_primary_phone: checkout.primaryPhone,
    p_email: checkout.email || null,
    p_wilaya_id: checkout.wilayaId,
    p_municipality_id: checkout.municipalityId,
    p_delivery_method: checkout.deliveryMethod,
    p_pickup_location_id: checkout.pickupLocationId,
    p_detailed_address: checkout.detailedAddress,
    p_customer_notes: checkout.customerNotes ?? null,
    p_items: checkout.items,
  });

  if (error) {
    const invalidRequest = error.code === "22023";
    return NextResponse.json(
      { error: invalidRequest ? "CART_OR_CHECKOUT_INVALID" : "ORDER_CREATION_UNAVAILABLE" },
      { status: invalidRequest ? 400 : 503, headers: privateHeaders },
    );
  }

  return NextResponse.json({
    ...data,
    trackingToken,
    trackingUrl: `/track/${trackingToken}`,
    paymentMethod: "CASH_ON_DELIVERY",
  }, { status: 201, headers: privateHeaders });
}