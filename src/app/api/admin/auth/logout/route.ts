import { NextResponse } from "next/server";
import { getAdminCookieNames } from "@/lib/admin/auth";

export async function POST() {
  const { accessCookie, refreshCookie } = getAdminCookieNames();
  const response = NextResponse.json({ status: "SIGNED_OUT" });
  response.cookies.set(accessCookie, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
  response.cookies.set(refreshCookie, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
  return response;
}
