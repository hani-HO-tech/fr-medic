import { NextResponse } from "next/server";
import { z } from "zod";
import { getPublicSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const querySchema = z.string().uuid();

export async function GET(request: Request) {
  const municipalityId = new URL(request.url).searchParams.get("municipalityId");
  if (!municipalityId || !querySchema.safeParse(municipalityId).success) {
    return NextResponse.json({ error: "INVALID_MUNICIPALITY" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  const supabase = getPublicSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "LOCATIONS_UNCONFIGURED" }, { status: 503, headers: { "Cache-Control": "no-store" } });

  const { data, error } = await supabase
    .from("pickup_locations_cache")
    .select("id,provider_code,name_fr,name_ar,municipality_id")
    .eq("municipality_id", municipalityId)
    .eq("is_active", true)
    .order("name_fr");

  if (error) return NextResponse.json({ error: "LOCATIONS_UNAVAILABLE" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}