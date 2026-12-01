import "server-only";

import { createHash } from "node:crypto";
import { getPublicSupabaseClient } from "@/lib/supabase/server";

export interface PublicOrderTracking {
  orderReference: string;
  status: string;
  deliveryMethod: "HOME" | "YALIDINE_OFFICE";
  itemSubtotal: number;
  shippingFeeStatus: "UNCONFIRMED" | "ESTIMATE" | "CONFIRMED";
  shippingFeeEstimate: number | null;
  shippingFeeConfirmed: number | null;
  totalAmount: number | null;
  createdAt: string;
  items: Array<{
    nameFr: string;
    nameAr: string;
    variantNameFr: string | null;
    variantNameAr: string | null;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
  events: Array<{ status: string; createdAt: string }>;
}

export async function getGuestOrderTracking(token: string): Promise<PublicOrderTracking | null> {
  const supabase = getPublicSupabaseClient();
  if (!supabase || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;

  const hashHex = createHash("sha256").update(token, "utf8").digest("hex");
  const { data, error } = await supabase.rpc("get_public_order_tracking", {
    p_tracking_token_hash: hashHex,
  });

  if (error || !data || typeof data !== "object") return null;
  return data as unknown as PublicOrderTracking;
}