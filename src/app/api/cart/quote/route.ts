import { NextResponse } from "next/server";
import { getPublicSupabaseClient } from "@/lib/supabase/server";
import { cartItemsSchema } from "@/lib/orders/schemas";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const supabase = getPublicSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "CATALOG_UNCONFIGURED" }, { status: 503, headers: { "Cache-Control": "no-store" } });

  let body: unknown;
  try {
    if (Number(request.headers.get("content-length") ?? 0) > 32768) {
      return NextResponse.json({ error: "REQUEST_TOO_LARGE" }, { status: 413, headers: { "Cache-Control": "no-store" } });
    }
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  const parsed = cartItemsSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "INVALID_CART" }, { status: 400, headers: { "Cache-Control": "no-store" } });

  const { data, error } = await supabase.rpc("get_guest_cart_quote", { p_items: parsed.data });
  if (error) return NextResponse.json({ error: "CATALOG_UNAVAILABLE" }, { status: 503, headers: { "Cache-Control": "no-store" } });

  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}