import { NextResponse } from "next/server";
import { getPublicSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = getPublicSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "LOCATIONS_UNCONFIGURED" }, { status: 503, headers: { "Cache-Control": "no-store" } });

  const { data, error } = await supabase.from("wilayas").select("id,code,name_fr,name_ar").eq("is_active", true).order("code");
  if (error) return NextResponse.json({ error: "LOCATIONS_UNAVAILABLE" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}