"use client";

import Link from "next/link";
import { useState } from "react";
import toast from "react-hot-toast";
import PageHeader from "@/components/PageHeader";
import ProductImage from "@/components/ProductImage";
import Loading, { ErrorMessage } from "@/components/Loading";
import { getApiErrorMessage } from "@/lib/api";
import { formatTwd } from "@/lib/format";
import { useCategories, useProducts } from "@/lib/query-hooks";
import type { Product } from "@/lib/types";
import { useCartStore } from "@/store/useCartStore";
import { useLiffStore } from "@/store/useLiffStore";

const ALL = "all";

export default function ShopPage() {
  const profile = useLiffStore((s) => s.profile);
  const addItem = useCartStore((s) => s.addItem);
  const { data: categories = [] } = useCategories();
  const { data: products = [], isLoading, error } = useProducts();
  const [selectedCategory, setSelectedCategory] = useState(ALL);

  const filtered =
    selectedCategory === ALL
      ? products
      : products.filter((p) => p.categoryId === selectedCategory);

  const handleAddToCart = (product: Product) => {
    addItem({
      productId: product.id,
      productName: product.name,
      unitPrice: product.price,
      quantity: 1,
      imageUrl: product.images[0],
      maxStock: product.stock,
    });
    toast.success("已加入購物車");
  };

  return (
    <div>
      <PageHeader
        title="商品"
        subtitle={profile ? `嗨，${profile.displayName} 👋` : undefined}
      >
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {[{ id: ALL, name: "全部" }, ...categories].map((category) => (
            <button
              key={category.id}
              onClick={() => setSelectedCategory(category.id)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                selectedCategory === category.id
                  ? "bg-brand-600 text-white"
                  : "bg-gray-100 text-gray-600"
              }`}
            >
              {category.name}
            </button>
          ))}
        </div>
      </PageHeader>

      {isLoading ? (
        <Loading />
      ) : error ? (
        <div className="p-4">
          <ErrorMessage message={getApiErrorMessage(error, "目前無法載入商品")} />
        </div>
      ) : filtered.length === 0 ? (
        <p className="py-16 text-center text-gray-400">此分類目前沒有商品</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 p-4">
          {filtered.map((product) => {
            const soldOut = product.stock === 0;
            return (
              <div
                key={product.id}
                className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm"
              >
                <Link href={`/shop/${product.id}`}>
                  <ProductImage
                    src={product.images[0]}
                    alt={product.name}
                    sizes="(max-width: 448px) 50vw, 224px"
                    soldOut={soldOut}
                  />
                </Link>
                <div className="p-3">
                  <Link href={`/shop/${product.id}`}>
                    <h3 className="line-clamp-2 text-sm font-medium text-gray-900">
                      {product.name}
                    </h3>
                  </Link>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="font-bold text-brand-700">
                      {formatTwd(product.price)}
                    </span>
                    <button
                      onClick={() => handleAddToCart(product)}
                      disabled={soldOut}
                      aria-label={`將 ${product.name} 加入購物車`}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-lg text-white active:scale-90 disabled:bg-gray-200 disabled:text-gray-400"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
