import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicCatalog } from "@/lib/catalog/public";
import CategoryListing from "./category-listing";

export const dynamic = "force-dynamic";

type CategoryPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const catalog = await getPublicCatalog({ categorySlug: slug });
  const category = catalog.categories.find((item) => item.slug === slug);
  return category ? { title: `${category.name_fr} | FR MEDIC` } : { title: "FR MEDIC" };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const catalog = await getPublicCatalog({ categorySlug: slug });
  const category = catalog.categories.find((item) => item.slug === slug);

  if (catalog.status !== "ready" || !category) notFound();

  return <CategoryListing category={category} products={catalog.products} />;
}