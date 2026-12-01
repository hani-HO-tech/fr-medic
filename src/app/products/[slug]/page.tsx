import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicProductBySlug } from "@/lib/catalog/public";
import ProductDetail from "./product-detail";

export const dynamic = "force-dynamic";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getPublicProductBySlug(slug);
  return product ? {
    title: `${product.name_fr} | FR MEDIC`,
    description: product.short_description_fr ?? product.description_fr ?? undefined,
  } : { title: "FR MEDIC" };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getPublicProductBySlug(slug);
  if (!product) notFound();
  return <ProductDetail product={product} />;
}