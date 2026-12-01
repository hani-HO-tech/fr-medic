import AdminLoginForm from "./admin-login-form";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ mfa?: string }>;
}) {
  const params = await searchParams;
  return <AdminLoginForm initialNeedsMfa={params.mfa === "1"} />;
}
