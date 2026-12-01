import { NextResponse } from "next/server";
import { getServerAdminSupabaseClient, getAdminCookieNames } from "@/lib/admin/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await getServerAdminSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) return NextResponse.json({ error: "MFA_UNAVAILABLE" }, { status: 503 });
  return NextResponse.json({
    totp: (data.totp ?? []).filter((factor) => factor.status === "verified").map((factor) => ({ id: factor.id })),
  });
}

export async function POST(request: Request) {
  const supabase = await getServerAdminSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_REQUEST" }, { status: 400 });
  }
  const { action, factorId, code } = body as { action?: unknown; factorId?: unknown; code?: unknown };
  if (action === "enroll") {
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "FR MEDIC administrator" });
    if (error || !data) return NextResponse.json({ error: "MFA_ENROLLMENT_FAILED" }, { status: 503 });
    return NextResponse.json({ factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret });
  }
  if (action === "verify" && typeof factorId === "string" && typeof code === "string" && /^\d{6}$/.test(code)) {
    const challenge = await supabase.auth.mfa.challenge({ factorId });
    if (challenge.error) return NextResponse.json({ error: "MFA_CHALLENGE_FAILED" }, { status: 400 });
    const verified = await supabase.auth.mfa.verify({ factorId, challengeId: challenge.data.id, code });
    if (verified.error || !verified.data.access_token || !verified.data.refresh_token) {
      return NextResponse.json({ error: "INVALID_MFA_CODE" }, { status: 401 });
    }

    const { accessCookie, refreshCookie } = getAdminCookieNames();
    const response = NextResponse.json({ status: "AAL2" });
    const secure = process.env.NODE_ENV === "production";
    response.cookies.set(accessCookie, verified.data.access_token, {
      httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: 60 * 60,
    });
    response.cookies.set(refreshCookie, verified.data.refresh_token, {
      httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: 60 * 60 * 24 * 30,
    });
    return response;
  }
  return NextResponse.json({ error: "INVALID_REQUEST" }, { status: 400 });
}
