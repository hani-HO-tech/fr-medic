"use client";

import { useSyncExternalStore } from "react";

const storageKey = "fr-medic-cart-v1";
const changeEvent = "fr-medic-cart-change";
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface CartItem {
  productId: string;
  variantId: string | null;
  quantity: number;
}

function normalizeCart(value: unknown): CartItem[] {
  if (!Array.isArray(value)) return [];

  const items = new Map<string, CartItem>();
  for (const candidate of value) {
    if (!candidate || typeof candidate !== "object") continue;
    const item = candidate as Record<string, unknown>;
    if (typeof item.productId !== "string" || !uuidPattern.test(item.productId)) continue;
    if (item.variantId !== null && (typeof item.variantId !== "string" || !uuidPattern.test(item.variantId))) continue;
    if (typeof item.quantity !== "number" || !Number.isInteger(item.quantity) || item.quantity < 1) continue;

    const key = `${item.productId}:${item.variantId ?? "simple"}`;
    const existing = items.get(key);
    items.set(key, {
      productId: item.productId,
      variantId: item.variantId,
      quantity: Math.min(99, (existing?.quantity ?? 0) + item.quantity),
    });
  }

  return [...items.values()];
}

function getSnapshot(): string {
  if (typeof window === "undefined") return "[]";
  try {
    return JSON.stringify(normalizeCart(JSON.parse(window.localStorage.getItem(storageKey) ?? "[]")));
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

function writeCart(items: CartItem[]) {
  window.localStorage.setItem(storageKey, JSON.stringify(normalizeCart(items)));
  window.dispatchEvent(new Event(changeEvent));
}

export function useCart() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => "[]");
  let items: CartItem[] = [];
  try {
    items = normalizeCart(JSON.parse(snapshot));
  } catch {
    items = [];
  }

  function addItem(productId: string, variantId: string | null) {
    const currentItems = normalizeCart(JSON.parse(getSnapshot()));
    writeCart([...currentItems, { productId, variantId, quantity: 1 }]);
  }

  function setQuantity(productId: string, variantId: string | null, quantity: number) {
    const currentItems = normalizeCart(JSON.parse(getSnapshot()));
    writeCart(currentItems.map((item) => item.productId === productId && item.variantId === variantId
      ? { ...item, quantity: Math.max(1, Math.min(99, Math.trunc(quantity))) }
      : item));
  }

  function removeItem(productId: string, variantId: string | null) {
    const currentItems = normalizeCart(JSON.parse(getSnapshot()));
    writeCart(currentItems.filter((item) => item.productId !== productId || item.variantId !== variantId));
  }

  function clearCart() {
    writeCart([]);
  }

  return { items, itemCount: items.reduce((count, item) => count + item.quantity, 0), addItem, setQuantity, removeItem, clearCart };
}