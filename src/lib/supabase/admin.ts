import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let checkoutClient: SupabaseClient | null | undefined;

export function getCheckoutSupabaseClient(): SupabaseClient | null {
  if (checkoutClient !== undefined) return checkoutClient;

  const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!projectUrl || !secretKey || secretKey.includes("YOUR_SERVER_ONLY_SECRET_KEY")) {
    checkoutClient = null;
    return checkoutClient;
  }

  try {
    const url = new URL(projectUrl);
    const localProject = ["localhost", "127.0.0.1"].includes(url.hostname) && url.protocol === "http:";
    if (url.protocol !== "https:" && !localProject) {
      checkoutClient = null;
      return checkoutClient;
    }
  } catch {
    checkoutClient = null;
    return checkoutClient;
  }

  checkoutClient = createClient(projectUrl, secretKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });

  return checkoutClient;
}