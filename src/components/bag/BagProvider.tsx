"use client";

import { createContext, use, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { site } from "@/config/site";
import { SIZES, type BagProduct, type Size } from "@/data/products";

export type BagLine = { productId: string; size: Size; qty: number };

type BagContextValue = {
  /** Lines for designs that are still on sale; others are dropped from view. */
  lines: BagLine[];
  products: Map<string, BagProduct>;
  count: number;
  /** False during server render and hydration; true once the saved bag is read. */
  ready: boolean;
  add: (line: BagLine) => void;
  setQty: (productId: string, size: Size, qty: number) => void;
  remove: (productId: string, size: Size) => void;
  clear: () => void;
};

const BagContext = createContext<BagContextValue | null>(null);
const KEY = "cw_bag_v1";
const SERVER_SNAPSHOT: BagLine[] = [];

/** Shape check only; whether a design is still on sale is checked against the catalog in the provider. */
function sanitize(raw: unknown): BagLine[] {
  if (!Array.isArray(raw)) return [];
  const out: BagLine[] = [];
  for (const item of raw.slice(0, 50)) {
    const l = item as Partial<BagLine>;
    if (typeof l.productId !== "string" || l.productId.length > 40) continue;
    if (!SIZES.includes(l.size as Size)) continue;
    const qty = Math.min(site.maxQtyPerLine, Math.max(1, Math.floor(Number(l.qty) || 0)));
    out.push({ productId: l.productId, size: l.size as Size, qty });
  }
  return out;
}

// A tiny external store over localStorage, shared by every component and tab.
const listeners = new Set<() => void>();
let snapshot: BagLine[] | null = null;

function read(): BagLine[] {
  // Storage can throw (private mode, blocked storage); then the bag lives in memory only.
  try {
    return sanitize(JSON.parse(localStorage.getItem(KEY) ?? "[]"));
  } catch {
    return snapshot ?? [];
  }
}

function getSnapshot(): BagLine[] {
  if (snapshot === null) snapshot = read();
  return snapshot;
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    snapshot = read();
    onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function write(next: BagLine[]) {
  snapshot = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
}

const noopSubscribe = () => () => {};

export function BagProvider({ catalog, children }: { catalog: BagProduct[]; children: ReactNode }) {
  const saved = useSyncExternalStore(subscribe, getSnapshot, () => SERVER_SNAPSHOT);
  const ready = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const products = useMemo(() => new Map(catalog.map((p) => [p.id, p])), [catalog]);
  const lines = useMemo(
    () =>
      saved.filter((l) => {
        const p = products.get(l.productId);
        return p?.purchasable && p.sizes.includes(l.size);
      }),
    [saved, products],
  );

  const value = useMemo<BagContextValue>(() => {
    const find = (id: string, size: Size) => lines.findIndex((l) => l.productId === id && l.size === size);
    return {
      lines,
      products,
      ready,
      count: lines.reduce((n, l) => n + l.qty, 0),
      add(line) {
        const i = find(line.productId, line.size);
        const next = [...lines];
        if (i >= 0) next[i] = { ...next[i]!, qty: Math.min(site.maxQtyPerLine, next[i]!.qty + line.qty) };
        else next.push({ ...line, qty: Math.min(site.maxQtyPerLine, line.qty) });
        write(next);
      },
      setQty(productId, size, qty) {
        const q = Math.min(site.maxQtyPerLine, Math.max(1, Math.floor(qty)));
        write(lines.map((l) => (l.productId === productId && l.size === size ? { ...l, qty: q } : l)));
      },
      remove(productId, size) {
        write(lines.filter((l) => !(l.productId === productId && l.size === size)));
      },
      clear() {
        write([]);
      },
    };
  }, [lines, products, ready]);

  return <BagContext value={value}>{children}</BagContext>;
}

export function useBag(): BagContextValue {
  const ctx = use(BagContext);
  if (!ctx) throw new Error("useBag must be used inside <BagProvider>");
  return ctx;
}
