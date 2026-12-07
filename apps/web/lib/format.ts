import type { DeliveryType, OrderStatus, QuoteStatus } from "./types";

export function formatTwd(amount: number): string {
  return `NT$ ${new Intl.NumberFormat("zh-TW", {
    maximumFractionDigits: 2,
  }).format(amount)}`;
}

export function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat("zh-TW", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(value));
}

export const DELIVERY_LABELS: Record<DeliveryType, string> = {
  PICKUP: "面交／自取",
  DELIVERY: "宅配",
};

export const ORDER_STATUS: Record<OrderStatus, { label: string; color: string }> = {
  PENDING: { label: "待確認", color: "bg-yellow-100 text-yellow-700" },
  CONFIRMED: { label: "已確認", color: "bg-blue-100 text-blue-700" },
  SHIPPED: { label: "已出貨", color: "bg-indigo-100 text-indigo-700" },
  COMPLETED: { label: "已完成", color: "bg-gray-100 text-gray-600" },
  CANCELLED: { label: "已取消", color: "bg-red-100 text-red-500" },
};

export const QUOTE_STATUS: Record<QuoteStatus, { label: string; color: string }> = {
  PENDING: { label: "待估價", color: "bg-yellow-100 text-yellow-700" },
  QUOTED: { label: "已報價", color: "bg-blue-100 text-blue-700" },
  ACCEPTED: { label: "已成交", color: "bg-brand-100 text-brand-700" },
  CLOSED: { label: "已結案", color: "bg-gray-100 text-gray-600" },
};
