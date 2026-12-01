import { NextResponse } from "next/server";
import { z } from "zod";
import { getPublicSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const querySchema = z.string().uuid();

export async function GET(request: Request) {
  const wilayaId = new URL(request.url).searchParams.get("wilayaId");
  if (!wilayaId || !querySchema.safeParse(wilayaId).success) {
    return NextResponse.json({ error: "INVALID_WILAYA" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  const supabase = getPublicSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "LOCATIONS_UNCONFIGURED" }, { status: 503, headers: { "Cache-Control": "no-store" } });

  const { data, error } = await supabase
    .from("municipalities")
    .select("id,wilaya_id,name_fr,name_ar")
    .eq("wilaya_id", wilayaId)
    .eq("is_active", true)
    .order("name_fr");

  if (error) return NextResponse.json({ error: "LOCATIONS_UNAVAILABLE" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}