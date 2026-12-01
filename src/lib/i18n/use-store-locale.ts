"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import { brand, type StoreLocale } from "@/lib/config/brand";

const localeChangeEvent = "fr-medic-locale-change";

function getStoredLocale(): StoreLocale {
  if (typeof window === "undefined") return brand.defaultLocale;
  const savedLocale = window.localStorage.getItem("fr-medic-locale");
  return savedLocale === "fr" || savedLocale === "ar" ? savedLocale : brand.defaultLocale;
}

function subscribeToLocale(listener: () => void) {
  window.addEventListener(localeChangeEvent, listener);
  return () => window.removeEventListener(localeChangeEvent, listener);
}

export function useStoreLocale() {
  const locale = useSyncExternalStore(subscribeToLocale, getStoredLocale, () => brand.defaultLocale);

  useLayoutEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = brand.directionByLocale[locale];
  }, [locale]);

  function setLocale(nextLocale: StoreLocale) {
    window.localStorage.setItem("fr-medic-locale", nextLocale);
    window.dispatchEvent(new Event(localeChangeEvent));
  }

  return { locale, setLocale };
}