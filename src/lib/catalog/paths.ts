export type CatalogRouteKind = "categories" | "products";

const safeSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function catalogPath(kind: CatalogRouteKind, slug: string): string {
  return safeSlug.test(slug) ? `/${kind}/${encodeURIComponent(slug)}` : "/";
}