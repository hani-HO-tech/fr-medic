import "server-only";

import { cookies } from "next/headers";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getCheckoutSupabaseClient } from "@/lib/supabase/admin";

export type AdminAuthorization =
  | { status: "authorized"; userId: string; accessToken: string }
  | { status: "anonymous" }
  | { status: "mfa_required"; userId: string }
  | { status: "forbidden"; userId: string };

const accessCookie = "fr_medic_admin_access";
const refreshCookie = "fr_medic_admin_refresh";

export function getAdminCookieNames() {
  return { accessCookie, refreshCookie };
}

function decodeVerifiedAal(accessToken: string): "aal1" | "aal2" | null {
  const parts = accessToken.split(".");
  if (parts.length !== 3) return null;
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(Buffer.from(base64, "base64").toString("utf8")) as {
      exp?: number;
      aal?: string;
      sub?: string;
    };
    if (typeof payload.exp !== "number" || payload.exp * 1000 <= Date.now()) return null;
    if (payload.aal === "aal2") return "aal2";
    if (payload.aal === "aal1") return "aal1";
    return null;
  } catch {
    return null;
  }
}

export async function getServerAdminSupabaseClient(): Promise<SupabaseClient | null> {
  const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!projectUrl || !publishableKey || publishableKey.includes("REPLACE_ME")) return null;

  const cookieStore = await cookies();
  const accessToken = cookieStore.get(accessCookie)?.value;
  const refreshToken = cookieStore.get(refreshCookie)?.value;
  if (!accessToken || !refreshToken) return null;

  const supabase = createClient(projectUrl, publishableKey, {
    auth: { autoRefreshToken: false, detectSessionInUrl: false, persistSession: false },
  });
  const { error } = await supabase.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });
  if (error) return null;
  return supabase;
}

export async function authorizeAdmin(): Promise<AdminAuthorization> {
  const supabase = await getServerAdminSupabaseClient();
  if (!supabase) return { status: "anonymous" };

  const { data: userResult, error: userError } = await supabase.auth.getUser();
  if (userError || !userResult.user) return { status: "anonymous" };

  const cookieStore = await cookies();
  const accessToken = cookieStore.get(accessCookie)?.value;
  if (!accessToken) return { status: "anonymous" };

  const aal = decodeVerifiedAal(accessToken);
  if (!aal) return { status: "anonymous" };

  const serviceSupabase = getCheckoutSupabaseClient();
  if (!serviceSupabase) return { status: "anonymous" };

  const { data: profile, error: profileError } = await serviceSupabase
    .from("admin_profiles")
    .select("user_id,is_active")
    .eq("user_id", userResult.user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (profileError || !profile) return { status: "forbidden", userId: userResult.user.id };
  if (aal !== "aal2") return { status: "mfa_required", userId: userResult.user.id };

  return { status: "authorized", userId: userResult.user.id, accessToken };
}
