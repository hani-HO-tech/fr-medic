import type { Metadata } from "next";
import CartCheckout from "./cart-checkout";

export const metadata: Metadata = {
  title: "Panier | FR MEDIC",
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return <CartCheckout />;
}