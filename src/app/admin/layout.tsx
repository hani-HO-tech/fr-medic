import type { ReactNode } from "react";
import { forbidden, redirect } from "next/navigation";
import { authorizeAdmin } from "@/lib/admin/auth";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const authorization = await authorizeAdmin();
  if (authorization.status === "anonymous") redirect("/admin-login");
  if (authorization.status === "mfa_required") redirect("/admin-login?mfa=1");
  if (authorization.status === "forbidden") forbidden();
  return <>{children}</>;
}
