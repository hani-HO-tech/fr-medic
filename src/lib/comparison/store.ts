"use client";

import { useSyncExternalStore } from "react";

const storageKey = "fr-medic-comparison-v1";
const changeEvent = "fr-medic-comparison-change";
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalize(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id): id is string => typeof id === "string" && uuidPattern.test(id)))].slice(0, 4);
}

function getSnapshot(): string {
  if (typeof window === "undefined") return "[]";
  try {
    return JSON.stringify(normalize(JSON.parse(window.localStorage.getItem(storageKey) ?? "[]")));
  } catch {
    return "[]";
  }
}

function subscribe(listener: () => void) {
  window.addEventListener(changeEvent, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(changeEvent, listener);
    window.removeEventListener("storage", listener);
  };
}

function write(ids: string[]) {
  window.localStorage.setItem(storageKey, JSON.stringify(normalize(ids)));
  window.dispatchEvent(new Event(changeEvent));
}

export function useComparison() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => "[]");
  const ids = normalize(JSON.parse(snapshot));
  return {
    ids,
    count: ids.length,
    toggle: (id: string) => {
      const current = normalize(JSON.parse(getSnapshot()));
      write(current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
    },
    clear: () => write([]),
  };
}
