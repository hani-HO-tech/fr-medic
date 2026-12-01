import Link from "next/link";
import { getPublicCatalog } from "@/lib/catalog/public";
import CatalogProductCard from "@/app/catalog/product-card";

export const dynamic = "force-dynamic";

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const catalog = await getPublicCatalog();
  const query = q.trim().toLocaleLowerCase();
  const products = query
    ? catalog.products.filter((product) => `${product.name_fr} ${product.name_ar} ${product.brand?.name_fr ?? ""} ${product.brand?.name_ar ?? ""}`.toLocaleLowerCase().includes(query))
    : [];

  return (
    <main className="site-shell catalog-page">
      <p className="section-kicker">RECHERCHE</p>
      <h1 className="section-title">Résultats pour « {q || "—"} »</h1>
      {products.length ? (
        <div className="product-grid">{products.map((product) => <CatalogProductCard product={product} key={product.id} />)}</div>
      ) : (
        <p className="catalogue-empty">{query ? "Aucun produit ne correspond à cette recherche." : "Saisissez un terme de recherche."} <Link href="/">Retour à l’accueil</Link></p>
      )}
    </main>
  );
}
