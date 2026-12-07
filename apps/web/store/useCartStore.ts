"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItem {
  productId: string;
  productName: string;
  /** 加入購物車時的價格，僅供顯示；實際金額由 API 下單時計算 */
  unitPrice: number;
  quantity: number;
  imageUrl?: string;
  /** null 代表不追蹤庫存 */
  maxStock: number | null;
}

interface CartStore {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  totalItems: () => number;
  subtotal: () => number;
}

const clamp = (quantity: number, maxStock: number | null) =>
  maxStock === null ? quantity : Math.min(quantity, maxStock);

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (newItem) => {
        set((state) => {
          const existing = state.items.find(
            (i) => i.productId === newItem.productId,
          );
          if (!existing) {
            return {
              items: [
                ...state.items,
                { ...newItem, quantity: clamp(newItem.quantity, newItem.maxStock) },
              ],
            };
          }
          return {
            items: state.items.map((i) =>
              i.productId === newItem.productId
                ? {
                    ...i,
                    ...newItem,
                    quantity: clamp(i.quantity + newItem.quantity, newItem.maxStock),
                  }
                : i,
            ),
          };
        });
      },
      updateQuantity: (productId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId);
          return;
        }
        set((state) => ({
          items: state.items.map((i) =>
            i.productId === productId
              ? { ...i, quantity: clamp(quantity, i.maxStock) }
              : i,
          ),
        }));
      },
      removeItem: (productId) =>
        set((state) => ({
          items: state.items.filter((i) => i.productId !== productId),
        })),
      clearCart: () => set({ items: [] }),
      totalItems: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
      subtotal: () =>
        get().items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),
    }),
    { name: "bl-cart" },
  ),
);
