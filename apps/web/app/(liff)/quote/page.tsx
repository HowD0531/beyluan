"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import PageHeader from "@/components/PageHeader";
import { getLiffApiErrorMessage } from "@/lib/api";
import { buildQuoteChatMessage, sendToLineChat } from "@/lib/line-chat";
import { useCreateQuote } from "@/lib/query-hooks";

// 欄位依實際需要增減；後端 DTO 在 apps/api/src/quotes/dto/create-quote.dto.ts
interface QuoteForm {
  itemName: string;
  quantity: number;
  expectedPrice: number | undefined;
  contactPhone: string;
  description: string;
}

const inputClass =
  "w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none";

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-gray-700">{label}</span>
      {children}
      {error && <span className="block text-xs text-rose-600">{error}</span>}
    </label>
  );
}

export default function QuotePage() {
  const router = useRouter();
  const createQuote = useCreateQuote();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<QuoteForm>({
    defaultValues: {
      itemName: "",
      quantity: 1,
      expectedPrice: undefined,
      contactPhone: "",
      description: "",
    },
  });

  const onSubmit = async (form: QuoteForm) => {
    let quote;
    try {
      quote = await createQuote.mutateAsync({
        itemName: form.itemName,
        quantity: form.quantity,
        expectedPrice: form.expectedPrice,
        contactPhone: form.contactPhone || undefined,
        description: form.description,
      });
    } catch (error) {
      toast.error(getLiffApiErrorMessage(error, "送出失敗，請稍後再試"));
      return;
    }

    const result = await sendToLineChat([buildQuoteChatMessage(quote)]);
    if (result.sent) {
      toast.success("已傳到聊天室，老闆會在聊天室回覆估價");
    } else {
      toast(`估價單已建立，但未傳到聊天室：${result.reason}`, {
        icon: "⚠️",
        duration: 6000,
      });
    }
    router.replace("/orders?tab=quotes");
  };

  return (
    <div>
      <PageHeader title="估價詢問" subtitle="填寫後會傳到 LINE 聊天室，由老闆評估價格" />
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-4">
        <section className="space-y-4 rounded-xl bg-white p-4 shadow-sm">
          <Field label="商品名稱／型號" error={errors.itemName?.message}>
            <input
              className={inputClass}
              {...register("itemName", {
                required: "請填寫商品名稱或型號",
                maxLength: { value: 100, message: "最多 100 字" },
              })}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="數量" error={errors.quantity?.message}>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                className={inputClass}
                {...register("quantity", {
                  valueAsNumber: true,
                  required: "請填寫數量",
                  min: { value: 1, message: "至少 1" },
                  max: { value: 999, message: "最多 999" },
                })}
              />
            </Field>
            <Field label="期望價格（選填）" error={errors.expectedPrice?.message}>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                className={inputClass}
                {...register("expectedPrice", {
                  setValueAs: (value: string) =>
                    value === "" ? undefined : Number(value),
                  min: { value: 0, message: "不可小於 0" },
                })}
              />
            </Field>
          </div>

          <Field label="聯絡電話（選填）" error={errors.contactPhone?.message}>
            <input
              type="tel"
              className={inputClass}
              {...register("contactPhone", {
                maxLength: { value: 20, message: "最多 20 字" },
              })}
            />
          </Field>

          <Field label="詳細說明" error={errors.description?.message}>
            <textarea
              rows={5}
              placeholder="例如：商品狀況、版本、是否有配件或盒子"
              className={inputClass}
              {...register("description", {
                required: "請填寫說明",
                maxLength: { value: 1000, message: "最多 1000 字" },
              })}
            />
          </Field>
        </section>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-xl bg-brand-600 py-3 font-medium text-white disabled:bg-gray-300"
        >
          {isSubmitting ? "送出中…" : "送出估價"}
        </button>
      </form>
    </div>
  );
}
