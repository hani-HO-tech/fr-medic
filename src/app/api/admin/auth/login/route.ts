import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getAdminCookieNames } from "@/lib/admin/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length") ?? 0) > 32768) {
    return NextResponse.json({ error: "REQUEST_TOO_LARGE" }, { status: 413 });
  }
  const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!projectUrl || !publishableKey || publishableKey.includes("REPLACE_ME")) {
    return NextResponse.json({ error: "AUTH_UNAVAILABLE" }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_REQUEST" }, { status: 400 });
  }

  const { email, password } = body as { email?: unknown; password?: unknown };
  if (typeof email !== "string" || typeof password !== "string" || email.length > 254 || password.length > 512) {
    return NextResponse.json({ error: "INVALID_REQUEST" }, { status: 400 });
  }

  const supabase = createClient(projectUrl, publishableKey, {
    auth: { autoRefreshToken: false, detectSessionInUrl: false, persistSession: false },
  });
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error || !data.session) {
    return NextResponse.json({ error: "INVALID_CREDENTIALS" }, { status: 401 });
  }

  const { accessCookie, refreshCookie } = getAdminCookieNames();
  const response = NextResponse.json({ status: "AAL1" });
  const secure = process.env.NODE_ENV === "production";
  response.cookies.set(accessCookie, data.session.access_token, {
    httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: 60 * 60,
  });
  response.cookies.set(refreshCookie, data.session.refresh_token, {
    httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}
