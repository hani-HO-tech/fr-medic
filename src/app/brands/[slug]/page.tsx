import { notFound } from "next/navigation";
import { getPublicCatalog } from "@/lib/catalog/public";
import CatalogProductCard from "@/app/catalog/product-card";

export const dynamic = "force-dynamic";

export default async function BrandPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const catalog = await getPublicCatalog();
  const brand = catalog.brands.find((item) => item.slug === slug);
  if (!brand) notFound();
  const products = catalog.products.filter((product) => product.brand?.id === brand.id);

  return (
    <main className="site-shell catalog-page">
      <p className="section-kicker">MARQUE</p>
      <h1 className="section-title">{brand.name_fr}</h1>
      {products.length ? (
        <div className="product-grid">{products.map((product) => <CatalogProductCard product={product} key={product.id} />)}</div>
      ) : (
        <p className="catalogue-empty">Aucun produit publié pour cette marque pour le moment.</p>
      )}
    </main>
  );
}
