import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { brand } from "@/lib/config/brand";
import CookieBanner from "@/lib/consent/cookie-banner";

export const metadata: Metadata = {
  title: `${brand.name} | ${brand.descriptor}`,
  description:
    "FR MEDIC — votre univers parapharmacie, soins et beauté en Algérie.",
  openGraph: {
    title: `${brand.name} | ${brand.descriptor}`,
    description:
      "Un nouvel univers de parapharmacie, de soins et de beauté en Algérie.",
    type: "website",
    locale: "fr_DZ",
  },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="fr" dir="ltr">
      <body>{children}<CookieBanner /></body>
    </html>
  );
}
