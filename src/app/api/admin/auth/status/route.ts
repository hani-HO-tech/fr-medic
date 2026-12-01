import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/admin/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const authorization = await authorizeAdmin();
  if (authorization.status === "anonymous") {
    return NextResponse.json({ status: "ANONYMOUS" }, { status: 401 });
  }
  if (authorization.status === "mfa_required") {
    return NextResponse.json({ status: "AAL1" });
  }
  if (authorization.status === "forbidden") {
    return NextResponse.json({ status: "FORBIDDEN" }, { status: 403 });
  }
  return NextResponse.json({ status: "AAL2" });
}
