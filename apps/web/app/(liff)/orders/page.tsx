"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import PageHeader from "@/components/PageHeader";
import Loading, { ErrorMessage } from "@/components/Loading";
import { getLiffApiErrorMessage } from "@/lib/api";
import {
  DELIVERY_LABELS,
  ORDER_STATUS,
  QUOTE_STATUS,
  formatDateTime,
  formatTwd,
} from "@/lib/format";
import { useMyOrders, useMyQuotes } from "@/lib/query-hooks";

type Tab = "orders" | "quotes";

const TABS: { id: Tab; label: string; href: string }[] = [
  { id: "orders", label: "訂單", href: "/orders" },
  { id: "quotes", label: "估價單", href: "/orders?tab=quotes" },
];

export default function OrdersPage() {
  return (
    <Suspense fallback={<Loading />}>
      <OrdersContent />
    </Suspense>
  );
}

function OrdersContent() {
  const searchParams = useSearchParams();
  const tab: Tab = searchParams.get("tab") === "quotes" ? "quotes" : "orders";

  return (
    <div>
      <PageHeader title="我的訂單">
        <div className="mt-3 grid grid-cols-2 rounded-lg bg-gray-100 p-1 text-sm">
          {TABS.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              replace
              className={`rounded-md py-1.5 text-center font-medium ${
                tab === item.id ? "bg-white text-gray-900 shadow-sm" : "text-gray-500"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </PageHeader>
      <div className="space-y-3 p-4">
        {tab === "orders" ? <OrderList /> : <QuoteList />}
      </div>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="py-16 text-center text-gray-400">
      <p className="mb-3 text-4xl">📋</p>
      <p>{text}</p>
    </div>
  );
}

function OrderList() {
  const { data: orders = [], isLoading, error } = useMyOrders();

  if (isLoading) return <Loading />;
  if (error) {
    return <ErrorMessage message={getLiffApiErrorMessage(error, "目前無法載入訂單")} />;
  }
  if (orders.length === 0) return <EmptyState text="還沒有訂單記錄" />;

  return orders.map((order) => {
    const status = ORDER_STATUS[order.status];
    return (
      <Link
        key={order.id}
        href={`/orders/${order.id}`}
        className="block rounded-xl border border-gray-100 bg-white p-4 shadow-sm"
      >
        <div className="mb-2 flex items-start justify-between">
          <div>
            <p className="text-xs text-gray-400">{order.orderNo}</p>
            <p className="mt-0.5 text-xs text-gray-400">{formatDateTime(order.createdAt)}</p>
          </div>
          <span className={`rounded-full px-2 py-1 text-xs font-medium ${status.color}`}>
            {status.label}
          </span>
        </div>
        <p className="mb-2 line-clamp-2 text-sm text-gray-700">
          {order.items.map((item) => `${item.productName} × ${item.quantity}`).join("、")}
        </p>
        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-400">{DELIVERY_LABELS[order.deliveryType]}</span>
          <span className="font-bold text-brand-700">{formatTwd(order.totalAmount)}</span>
        </div>
      </Link>
    );
  });
}

function QuoteList() {
  const { data: quotes = [], isLoading, error } = useMyQuotes();

  if (isLoading) return <Loading />;
  if (error) {
    return <ErrorMessage message={getLiffApiErrorMessage(error, "目前無法載入估價單")} />;
  }
  if (quotes.length === 0) return <EmptyState text="還沒有估價記錄" />;

  return quotes.map((quote) => {
    const status = QUOTE_STATUS[quote.status];
    return (
      <div key={quote.id} className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
        <div className="mb-2 flex items-start justify-between">
          <div>
            <p className="text-xs text-gray-400">{quote.quoteNo}</p>
            <p className="mt-0.5 text-xs text-gray-400">{formatDateTime(quote.createdAt)}</p>
          </div>
          <span className={`rounded-full px-2 py-1 text-xs font-medium ${status.color}`}>
            {status.label}
          </span>
        </div>
        <p className="text-sm font-medium text-gray-900">
          {quote.itemName} × {quote.quantity}
        </p>
        <p className="mt-1 line-clamp-2 text-sm text-gray-500">{quote.description}</p>
        <div className="mt-2 flex items-center justify-between text-sm">
          <span className="text-gray-400">
            期望：{quote.expectedPrice === null ? "未填" : formatTwd(quote.expectedPrice)}
          </span>
          {quote.quotedPrice !== null && (
            <span className="font-bold text-brand-700">
              報價 {formatTwd(quote.quotedPrice)}
            </span>
          )}
        </div>
      </div>
    );
  });
}
