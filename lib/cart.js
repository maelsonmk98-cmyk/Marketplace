"use client";

import { useSyncExternalStore } from "react";

const key = "alcance-cart-v1";
const changeEvent = "alcance-cart-changed";
const empty = "[]";

function snapshot() {
  try {
    return window.localStorage.getItem(key) ?? empty;
  } catch {
    return empty;
  }
}

function subscribe(listener) {
  window.addEventListener("storage", listener);
  window.addEventListener(changeEvent, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(changeEvent, listener);
  };
}

function parseCart(value) {
  try {
    const data = JSON.parse(value);
    return Array.isArray(data) ? data.filter((item) => item &&
      typeof item.productId === "string" && typeof item.variantId === "string" &&
      Number.isInteger(item.quantity) && item.quantity > 0 && item.quantity <= 99).slice(0, 30) : [];
  } catch {
    return [];
  }
}

export function useCart() {
  return parseCart(useSyncExternalStore(subscribe, snapshot, () => empty));
}

export function updateCart(productId, variantId, quantity, increment = false) {
  const items = parseCart(snapshot());
  const existing = items.find((item) => item.variantId === variantId);
  const next = Math.min(99, increment ? quantity + (existing?.quantity ?? 0) : quantity);
  if (existing) existing.quantity = next;
  else {
    if (items.length >= 30) throw new Error("O carrinho aceita até 30 variações diferentes.");
    items.push({ productId, variantId, quantity: next });
  }
  window.localStorage.setItem(key, JSON.stringify(items.filter((item) => item.quantity > 0)));
  window.dispatchEvent(new Event(changeEvent));
}

export function clearSubmittedCart(submitted) {
  const items = parseCart(snapshot()).map(item => {
    const line = submitted.find(row => row.variantId === item.variantId);
    return { ...item, quantity: item.quantity - (line?.quantity ?? 0) };
  });
  window.localStorage.setItem(key, JSON.stringify(items.filter(item => item.quantity > 0)));
  window.dispatchEvent(new Event(changeEvent));
}
