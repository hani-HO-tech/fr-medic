import Link from "next/link";

export default function AdminDashboardPage() {
  const modules = ["Vue générale", "Produits", "Variantes", "Catégories", "Marques", "Inventaire", "Commandes", "Yalidine", "Clients", "Promotions", "Avis", "Accueil", "Analyses", "Règlements COD", "Exports", "Journal d’activité", "Paramètres"];
  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <strong>FR MEDIC</strong>
        <nav>{modules.map((module) => <span key={module}>{module}</span>)}</nav>
        <form action="/api/admin/auth/logout" method="post"><button type="submit">Déconnexion</button></form>
      </aside>
      <section className="admin-content">
        <p className="section-kicker">ADMINISTRATION</p>
        <h1>Tableau de bord</h1>
        <p>Accès confirmé avec une session Supabase AAL2. Les actions sensibles doivent chacune appeler le même garde serveur.</p>
        <Link href="/">Retour à la boutique</Link>
      </section>
    </main>
  );
}
