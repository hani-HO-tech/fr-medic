import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://fr-medic.example";
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/track/"] },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
