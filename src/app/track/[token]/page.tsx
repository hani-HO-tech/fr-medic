import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getGuestOrderTracking } from "@/lib/orders/tracking";
import TrackingDetails from "./tracking-details";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Suivi de commande | FR MEDIC",
  robots: { index: false, follow: false },
};

export default async function TrackingPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const order = await getGuestOrderTracking(token);
  if (!order) notFound();
  return <TrackingDetails order={order} />;
}