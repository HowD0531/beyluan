/**
 * React Query hooks。staleTime 等預設值在 components/Providers.tsx。
 * 會員資料的 queryKey 一律以 "liff" 開頭，切換 LINE 帳號時 AuthGuard 會整批清除。
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet } from "./api";
import { liffApiGet, liffApiPost } from "./liff-api";
import { useLiffStore } from "@/store/useLiffStore";
import type {
  Category,
  CreateOrderRequest,
  CreateQuoteRequest,
  Order,
  Product,
  Quote,
} from "./types";

export const queryKeys = {
  categories: ["public", "categories"] as const,
  products: ["public", "products"] as const,
  product: (id: string) => ["public", "products", id] as const,
  liffOrders: (lineUid: string) => ["liff", lineUid, "orders"] as const,
  liffOrder: (lineUid: string, id: string) =>
    ["liff", lineUid, "orders", id] as const,
  liffQuotes: (lineUid: string) => ["liff", lineUid, "quotes"] as const,
};

/** 目前登入的 LINE UID；尚未取得會員 session 時為 undefined。 */
function useMemberLineUid() {
  const lineUid = useLiffStore((s) => s.profile?.userId);
  const isLoggedIn = useLiffStore((s) => s.isLoggedIn);
  return isLoggedIn ? lineUid : undefined;
}

// ─── 公開商品目錄 ────────────────────────────────────────────────────────────

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: ({ signal }) => apiGet<Category[]>("/categories", { signal }),
  });
}

export function useProducts() {
  return useQuery({
    queryKey: queryKeys.products,
    queryFn: ({ signal }) => apiGet<Product[]>("/products", { signal }),
  });
}

export function useProduct(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.product(id ?? ""),
    queryFn: ({ signal }) => apiGet<Product>(`/products/${id}`, { signal }),
    enabled: Boolean(id),
  });
}

// ─── 會員訂單 ────────────────────────────────────────────────────────────────

export function useMyOrders() {
  const lineUid = useMemberLineUid();
  return useQuery({
    queryKey: queryKeys.liffOrders(lineUid ?? ""),
    queryFn: ({ signal }) =>
      liffApiGet<Order[]>("/members/me/orders", { signal }),
    enabled: Boolean(lineUid),
    retry: false,
  });
}

export function useMyOrder(id: string | undefined) {
  const lineUid = useMemberLineUid();
  return useQuery({
    queryKey: queryKeys.liffOrder(lineUid ?? "", id ?? ""),
    queryFn: ({ signal }) =>
      liffApiGet<Order>(`/members/me/orders/${id}`, { signal }),
    enabled: Boolean(lineUid && id),
    retry: false,
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();
  const lineUid = useMemberLineUid();
  return useMutation({
    mutationFn: (payload: CreateOrderRequest) =>
      liffApiPost<Order, CreateOrderRequest>("/members/me/orders", payload),
    onSuccess: (order) => {
      queryClient.setQueryData(
        queryKeys.liffOrder(lineUid ?? "", order.id),
        order,
      );
      void queryClient.invalidateQueries({
        queryKey: queryKeys.liffOrders(lineUid ?? ""),
      });
      // 下單會扣庫存
      void queryClient.invalidateQueries({ queryKey: queryKeys.products });
    },
  });
}

// ─── 會員估價單 ──────────────────────────────────────────────────────────────

export function useMyQuotes() {
  const lineUid = useMemberLineUid();
  return useQuery({
    queryKey: queryKeys.liffQuotes(lineUid ?? ""),
    queryFn: ({ signal }) =>
      liffApiGet<Quote[]>("/members/me/quotes", { signal }),
    enabled: Boolean(lineUid),
    retry: false,
  });
}

export function useCreateQuote() {
  const queryClient = useQueryClient();
  const lineUid = useMemberLineUid();
  return useMutation({
    mutationFn: (payload: CreateQuoteRequest) =>
      liffApiPost<Quote, CreateQuoteRequest>("/members/me/quotes", payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.liffQuotes(lineUid ?? ""),
      });
    },
  });
}
