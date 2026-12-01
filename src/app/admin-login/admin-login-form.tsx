"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ShieldCheck } from "lucide-react";

export default function AdminLoginForm({ initialNeedsMfa }: { initialNeedsMfa: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [status, setStatus] = useState("");
  const [needsMfa, setNeedsMfa] = useState(initialNeedsMfa);
  const [factorId, setFactorId] = useState("");
  const [qrCode, setQrCode] = useState("");
  const [secret, setSecret] = useState("");

  async function listOrEnroll() {
    setStatus("");
    const factors = await fetch("/api/admin/auth/mfa", { cache: "no-store" });
    if (!factors.ok) {
      setStatus("Facteur MFA indisponible.");
      return;
    }
    const data = await factors.json() as { totp: Array<{ id: string }> };
    if (data.totp.length) {
      setFactorId(data.totp[0].id);
      return;
    }
    const enrolled = await fetch("/api/admin/auth/mfa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "enroll" }),
    });
    if (!enrolled.ok) {
      setStatus("Impossible d’inscrire le facteur TOTP.");
      return;
    }
    const enrollment = await enrolled.json() as { factorId: string; qrCode: string; secret: string };
    setFactorId(enrollment.factorId);
    setQrCode(enrollment.qrCode);
    setSecret(enrollment.secret);
  }

  async function signIn(event: React.FormEvent) {
    event.preventDefault();
    setStatus("");
    const response = await fetch("/api/admin/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!response.ok) {
      setStatus("Identifiants invalides.");
      return;
    }
    setNeedsMfa(true);
    window.history.replaceState(null, "", "/admin-login?mfa=1");
    await listOrEnroll();
  }

  async function verifyCode(event: React.FormEvent) {
    event.preventDefault();
    if (!factorId) return;
    const response = await fetch("/api/admin/auth/mfa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "verify", factorId, code }),
    });
    if (!response.ok) {
      setStatus("Code MFA invalide.");
      return;
    }
    router.push("/admin");
  }

  return (
    <main className="admin-login-shell">
      <div className="admin-login">
        <ShieldCheck size={28} aria-hidden="true" />
        <p className="section-kicker">ACCÈS ADMINISTRATEUR</p>
        <h1>Connexion sécurisée</h1>
        {!needsMfa ? (
          <form onSubmit={signIn}>
            <label>E-mail<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="username" required /></label>
            <label>Mot de passe<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required /></label>
            <button className="purchase-button purchase-button-primary" type="submit">Continuer</button>
          </form>
        ) : (
          <form onSubmit={verifyCode}>
            {qrCode && <div><p>Ajoutez ce secret à votre application authenticator.</p><Image src={qrCode} alt="QR code TOTP" width={180} height={180} unoptimized /><code>{secret}</code></div>}
            <label>Code TOTP à 6 chiffres<input inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(event) => setCode(event.target.value)} required disabled={!factorId} /></label>
            <button className="purchase-button purchase-button-primary" type="submit" disabled={!factorId}>Vérifier</button>
          </form>
        )}
        {status && <p className="form-error" role="alert">{status}</p>}
        <p className="admin-note">Supabase TOTP est requis pour produire une véritable session AAL2. Le code e-mail personnalisé n’est pas utilisé comme MFA.</p>
      </div>
    </main>
  );
}
