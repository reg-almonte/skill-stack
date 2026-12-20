"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { ComparableItem } from "@/lib/compatibility";

interface StackContextValue {
  compareItems: ComparableItem[];
  stackItems: ComparableItem[];
  toggleCompare: (item: ComparableItem) => void;
  toggleStack: (item: ComparableItem) => void;
  clearCompare: () => void;
  clearStack: () => void;
}

const StackContext = createContext<StackContextValue | null>(null);
const COMPARE_KEY = "skill-stack:compare";
const CART_KEY = "skill-stack:cart";

function readStored(key: string): ComparableItem[] {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as ComparableItem[]) : [];
  } catch {
    return [];
  }
}

export function StackProvider({ children }: { children: React.ReactNode }) {
  const [compareItems, setCompareItems] = useState<ComparableItem[]>([]);
  const [stackItems, setStackItems] = useState<ComparableItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setCompareItems(readStored(COMPARE_KEY));
    setStackItems(readStored(CART_KEY));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem(COMPARE_KEY, JSON.stringify(compareItems));
  }, [compareItems, hydrated]);

  useEffect(() => {
    if (hydrated) localStorage.setItem(CART_KEY, JSON.stringify(stackItems));
  }, [stackItems, hydrated]);

  function toggleCompare(item: ComparableItem) {
    setCompareItems((prev) => {
      if (prev.some((x) => x.id === item.id)) return prev.filter((x) => x.id !== item.id);
      if (prev.length >= 4) return prev;
      return [...prev, item];
    });
  }

  function toggleStack(item: ComparableItem) {
    setStackItems((prev) =>
      prev.some((x) => x.id === item.id) ? prev.filter((x) => x.id !== item.id) : [...prev, item]
    );
  }

  return (
    <StackContext.Provider
      value={{
        compareItems,
        stackItems,
        toggleCompare,
        toggleStack,
        clearCompare: () => setCompareItems([]),
        clearStack: () => setStackItems([]),
      }}
    >
      {children}
    </StackContext.Provider>
  );
}

export function useStack() {
  const ctx = useContext(StackContext);
  if (!ctx) throw new Error("useStack must be used inside StackProvider");
  return ctx;
}
