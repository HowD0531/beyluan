"use client";

import { useParams } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import Loading, { ErrorMessage } from "@/components/Loading";
import { getLiffApiErrorMessage } from "@/lib/api";
import {
  DELIVERY_LABELS,
  ORDER_STATUS,
  formatDateTime,
  formatTwd,
} from "@/lib/format";
import { useMyOrder } from "@/lib/query-hooks";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <span className="shrink-0 text-gray-500">{label}</span>
      <span className="text-right text-gray-900">{value}</span>
    </div>
  );
}

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: order, isLoading, error } = useMyOrder(id);

  return (
    <div>
      <PageHeader title="訂單明細" backHref="/orders" />
      {isLoading ? (
        <Loading />
      ) : error || !order ? (
        <div className="p-4">
          <ErrorMessage message={getLiffApiErrorMessage(error, "找不到訂單")} />
        </div>
      ) : (
        <div className="space-y-4 p-4">
          <section className="space-y-2 rounded-xl bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">{order.orderNo}</span>
              <span
                className={`rounded-full px-2 py-1 text-xs font-medium ${ORDER_STATUS[order.status].color}`}
              >
                {ORDER_STATUS[order.status].label}
              </span>
            </div>
            <Row label="下單時間" value={formatDateTime(order.createdAt)} />
          </section>

          <section className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
            <h2 className="font-bold text-gray-900">商品</h2>
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between gap-4 text-sm">
                <span className="text-gray-700">
                  {item.productName} × {item.quantity}
                </span>
                <span className="shrink-0 text-gray-900">{formatTwd(item.subtotal)}</span>
              </div>
            ))}
            <div className="flex justify-between border-t border-gray-100 pt-3">
              <span className="font-medium text-gray-900">合計</span>
              <span className="text-lg font-bold text-brand-700">
                {formatTwd(order.totalAmount)}
              </span>
            </div>
          </section>

          <section className="space-y-2 rounded-xl bg-white p-4 shadow-sm">
            <h2 className="font-bold text-gray-900">取貨資訊</h2>
            <Row label="取貨方式" value={DELIVERY_LABELS[order.deliveryType]} />
            <Row label="收件人" value={order.recipientName} />
            <Row label="電話" value={order.recipientPhone} />
            {order.deliveryAddress && <Row label="地址" value={order.deliveryAddress} />}
            {order.remark && <Row label="備註" value={order.remark} />}
          </section>
        </div>
      )}
    </div>
  );
}
