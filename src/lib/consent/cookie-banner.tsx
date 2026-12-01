"use client";

import { useSyncExternalStore } from "react";

const key = "fr-medic-cookie-consent-v1";
const changeEvent = "fr-medic-cookie-consent-change";

function getSnapshot() {
  return window.localStorage.getItem(key) ?? "";
}

function subscribe(listener: () => void) {
  window.addEventListener(changeEvent, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(changeEvent, listener);
    window.removeEventListener("storage", listener);
  };
}

export default function CookieBanner() {
  const consent = useSyncExternalStore(subscribe, getSnapshot, () => "");

  function save(value: "all" | "essential" | "custom", analytics = false, advertising = false) {
    window.localStorage.setItem(key, JSON.stringify({ value, analytics, advertising, date: new Date().toISOString() }));
    window.dispatchEvent(new Event(changeEvent));
  }

  if (consent) return null;
  return (
    <aside className="cookie-banner" role="dialog" aria-label="Préférences des cookies">
      <div><strong>Confidentialité</strong><p>Nous utilisons uniquement les cookies nécessaires avant votre choix. Les outils analytiques restent désactivés.</p></div>
      <div className="cookie-actions">
        <button type="button" onClick={() => save("essential")}>Essentiels uniquement</button>
        <button type="button" onClick={() => save("all", true, true)}>Tout accepter</button>
      </div>
    </aside>
  );
}
