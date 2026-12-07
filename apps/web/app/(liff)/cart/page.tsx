"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import toast from "react-hot-toast";
import PageHeader from "@/components/PageHeader";
import QuantityStepper from "@/components/QuantityStepper";
import { getLiffApiErrorMessage } from "@/lib/api";
import { DELIVERY_LABELS, formatTwd } from "@/lib/format";
import { buildOrderChatMessage, sendToLineChat } from "@/lib/line-chat";
import { useCreateOrder } from "@/lib/query-hooks";
import type { DeliveryType } from "@/lib/types";
import { useCartStore } from "@/store/useCartStore";

interface CheckoutForm {
  deliveryType: DeliveryType;
  recipientName: string;
  recipientPhone: string;
  deliveryAddress: string;
  remark: string;
}

const inputClass =
  "w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none";

export default function CartPage() {
  const router = useRouter();
  const { items, updateQuantity, removeItem, clearCart } = useCartStore();
  const subtotal = useCartStore((s) => s.subtotal());
  const createOrder = useCreateOrder();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutForm>({
    defaultValues: {
      deliveryType: "PICKUP",
      recipientName: "",
      recipientPhone: "",
      deliveryAddress: "",
      remark: "",
    },
  });
  const deliveryType = useWatch({ control, name: "deliveryType" });

  const onSubmit = async (form: CheckoutForm) => {
    let order;
    try {
      order = await createOrder.mutateAsync({
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        deliveryType: form.deliveryType,
        recipientName: form.recipientName,
        recipientPhone: form.recipientPhone,
        deliveryAddress:
          form.deliveryType === "DELIVERY" ? form.deliveryAddress : undefined,
        remark: form.remark || undefined,
      });
    } catch (error) {
      toast.error(getLiffApiErrorMessage(error, "下單失敗，請稍後再試"));
      return;
    }

    clearCart();
    const result = await sendToLineChat([buildOrderChatMessage(order)]);
    if (result.sent) {
      toast.success("下單成功，已通知老闆");
    } else {
      toast.success(`下單成功（${result.reason}）`, { duration: 5000 });
    }
    router.replace(`/orders/${order.id}`);
  };

  if (items.length === 0) {
    return (
      <div>
        <PageHeader title="購物車" />
        <div className="flex flex-col items-center px-4 py-20">
          <p className="mb-4 text-5xl">🛒</p>
          <p className="mb-6 text-gray-500">購物車是空的</p>
          <Link
            href="/shop"
            className="rounded-xl bg-brand-600 px-6 py-3 font-medium text-white"
          >
            去逛逛
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="購物車" />
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-4">
        <section className="divide-y divide-gray-100 rounded-xl bg-white shadow-sm">
          {items.map((item) => (
            <div key={item.productId} className="flex gap-3 p-3">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                {item.imageUrl && (
                  <Image
                    src={item.imageUrl}
                    alt={item.productName}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-medium text-gray-900">
                  {item.productName}
                </p>
                <p className="mt-1 text-sm text-brand-700">{formatTwd(item.unitPrice)}</p>
              </div>
              <QuantityStepper
                value={item.quantity}
                max={item.maxStock}
                onChange={(quantity) => updateQuantity(item.productId, quantity)}
                onBelowMin={() => removeItem(item.productId)}
              />
            </div>
          ))}
        </section>

        <section className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
          <h2 className="font-bold text-gray-900">取貨方式</h2>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(DELIVERY_LABELS) as DeliveryType[]).map((type) => (
              <label
                key={type}
                className={`cursor-pointer rounded-lg border px-3 py-2 text-center text-sm ${
                  deliveryType === type
                    ? "border-brand-600 bg-brand-50 text-brand-700"
                    : "border-gray-200 text-gray-600"
                }`}
              >
                <input
                  type="radio"
                  value={type}
                  className="sr-only"
                  {...register("deliveryType")}
                />
                {DELIVERY_LABELS[type]}
              </label>
            ))}
          </div>

          <input
            placeholder="收件人姓名"
            className={inputClass}
            {...register("recipientName", { required: "請填寫收件人姓名" })}
          />
          {errors.recipientName && (
            <p className="text-xs text-rose-600">{errors.recipientName.message}</p>
          )}

          <input
            type="tel"
            placeholder="手機號碼"
            className={inputClass}
            {...register("recipientPhone", { required: "請填寫手機號碼" })}
          />
          {errors.recipientPhone && (
            <p className="text-xs text-rose-600">{errors.recipientPhone.message}</p>
          )}

          {deliveryType === "DELIVERY" && (
            <>
              <input
                placeholder="宅配地址"
                className={inputClass}
                {...register("deliveryAddress", {
                  validate: (value, form) =>
                    form.deliveryType !== "DELIVERY" ||
                    value.trim() !== "" ||
                    "請填寫宅配地址",
                })}
              />
              {errors.deliveryAddress && (
                <p className="text-xs text-rose-600">{errors.deliveryAddress.message}</p>
              )}
            </>
          )}

          <textarea
            placeholder="備註（選填）"
            rows={2}
            className={inputClass}
            {...register("remark")}
          />
        </section>

        <div className="flex items-center justify-between rounded-xl bg-white p-4 shadow-sm">
          <span className="text-gray-600">合計</span>
          <span className="text-lg font-bold text-brand-700">{formatTwd(subtotal)}</span>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-xl bg-brand-600 py-3 font-medium text-white disabled:bg-gray-300"
        >
          {isSubmitting ? "送出中…" : "確認下單"}
        </button>
      </form>
    </div>
  );
}
