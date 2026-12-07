"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";
import PageHeader from "@/components/PageHeader";
import ProductImage from "@/components/ProductImage";
import QuantityStepper from "@/components/QuantityStepper";
import Loading, { ErrorMessage } from "@/components/Loading";
import { getApiErrorMessage } from "@/lib/api";
import { formatTwd } from "@/lib/format";
import { useProduct } from "@/lib/query-hooks";
import { useCartStore } from "@/store/useCartStore";

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: product, isLoading, error } = useProduct(id);
  const addItem = useCartStore((s) => s.addItem);
  const [quantity, setQuantity] = useState(1);

  if (isLoading) return <Loading />;
  if (error || !product) {
    return (
      <div>
        <PageHeader title="商品" backHref="/shop" />
        <div className="p-4">
          <ErrorMessage message={getApiErrorMessage(error, "找不到商品")} />
        </div>
      </div>
    );
  }

  const soldOut = product.stock === 0;

  return (
    <div>
      <PageHeader title={product.name} backHref="/shop" />
      <ProductImage
        src={product.images[0]}
        alt={product.name}
        sizes="(max-width: 448px) 100vw, 448px"
        soldOut={soldOut}
      />
      <div className="space-y-3 bg-white p-4">
        <h2 className="text-lg font-bold text-gray-900">{product.name}</h2>
        <p className="text-xl font-bold text-brand-700">{formatTwd(product.price)}</p>
        {product.stock !== null && (
          <p className="text-sm text-gray-500">庫存：{product.stock}</p>
        )}
        {product.description && (
          <p className="whitespace-pre-line text-sm text-gray-700">{product.description}</p>
        )}
      </div>

      <div className="flex items-center gap-3 p-4">
        <QuantityStepper
          value={quantity}
          max={product.stock}
          onChange={setQuantity}
          disabled={soldOut}
        />
        <button
          disabled={soldOut}
          onClick={() => {
            addItem({
              productId: product.id,
              productName: product.name,
              unitPrice: product.price,
              quantity,
              imageUrl: product.images[0],
              maxStock: product.stock,
            });
            toast.success("已加入購物車");
          }}
          className="flex-1 rounded-xl bg-brand-600 py-3 font-medium text-white disabled:bg-gray-300"
        >
          {soldOut ? "已售完" : "加入購物車"}
        </button>
      </div>
    </div>
  );
}
