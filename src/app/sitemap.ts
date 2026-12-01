import type { MetadataRoute } from "next";
import { getPublicCatalog } from "@/lib/catalog/public";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://fr-medic.example";
  const catalog = await getPublicCatalog();
  const entries: MetadataRoute.Sitemap = [
    "", "/cart", "/track", "/wishlist", "/compare", "/search", "/about", "/contact", "/faq",
    "/privacy", "/terms", "/delivery", "/returns", "/health",
  ].map((path) => ({ url: `${baseUrl}${path}`, changeFrequency: "weekly", priority: path === "" ? 1 : 0.6 }));

  for (const category of catalog.categories) entries.push({ url: `${baseUrl}/categories/${category.slug}`, changeFrequency: "weekly", priority: 0.8 });
  for (const brand of catalog.brands) entries.push({ url: `${baseUrl}/brands/${brand.slug}`, changeFrequency: "weekly", priority: 0.7 });
  for (const product of catalog.products) entries.push({ url: `${baseUrl}/products/${product.slug}`, changeFrequency: "daily", priority: 0.9 });
  return entries;
}
