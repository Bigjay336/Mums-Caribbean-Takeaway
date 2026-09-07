"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { CartLine, PickupLocation } from "@/lib/cart-types";

const STORAGE_KEY = "mums-cart-v1";
const LOCATION_KEY = "mums-pickup-location-v1";

type CartState = {
  lines: CartLine[];
  pickupLocation: PickupLocation | null;
};

type CartContextValue = {
  lines: CartLine[];
  pickupLocation: PickupLocation | null;
  setPickupLocation: (loc: PickupLocation) => void;
  addLine: (line: CartLine) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeLine: (key: string) => void;
  clearCart: () => void;
  subtotal: number;
  itemCount: number;
};

const CartContext = createContext<CartContextValue | null>(null);

function readStorage(): CartState {
  if (typeof window === "undefined") return { lines: [], pickupLocation: null };
  try {
    const lines = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as CartLine[];
    const pickupLocation = localStorage.getItem(LOCATION_KEY) as PickupLocation | null;
    return { lines: Array.isArray(lines) ? lines : [], pickupLocation: pickupLocation ?? null };
  } catch {
    return { lines: [], pickupLocation: null };
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [pickupLocation, setPickupLocationState] = useState<PickupLocation | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // Hydration-safe localStorage read: server and first client render must
    // both produce an empty cart, so this can only run post-mount.
    const state = readStorage();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLines(state.lines);
    setPickupLocationState(state.pickupLocation);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [lines, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    if (pickupLocation) localStorage.setItem(LOCATION_KEY, pickupLocation);
  }, [pickupLocation, hydrated]);

  const addLine = useCallback((line: CartLine) => {
    setLines((prev) => {
      const existing = prev.find((l) => l.key === line.key);
      if (existing) {
        return prev.map((l) =>
          l.key === line.key ? { ...l, quantity: l.quantity + line.quantity } : l
        );
      }
      return [...prev, line];
    });
  }, []);

  const updateQuantity = useCallback((key: string, quantity: number) => {
    setLines((prev) =>
      quantity <= 0
        ? prev.filter((l) => l.key !== key)
        : prev.map((l) => (l.key === key ? { ...l, quantity } : l))
    );
  }, []);

  const removeLine = useCallback((key: string) => {
    setLines((prev) => prev.filter((l) => l.key !== key));
  }, []);

  const clearCart = useCallback(() => setLines([]), []);

  const setPickupLocation = useCallback((loc: PickupLocation) => {
    setPickupLocationState(loc);
  }, []);

  const subtotal = useMemo(
    () => lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0),
    [lines]
  );
  const itemCount = useMemo(
    () => lines.reduce((sum, l) => sum + l.quantity, 0),
    [lines]
  );

  const value: CartContextValue = {
    lines,
    pickupLocation,
    setPickupLocation,
    addLine,
    updateQuantity,
    removeLine,
    clearCart,
    subtotal,
    itemCount,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
