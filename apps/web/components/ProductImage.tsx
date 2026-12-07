import Image from "next/image";

interface ProductImageProps {
  src: string | undefined;
  alt: string;
  sizes: string;
  soldOut?: boolean;
}

/** 正方形商品圖，外層需給寬度。 */
export default function ProductImage({ src, alt, sizes, soldOut }: ProductImageProps) {
  return (
    <div className="relative aspect-square bg-gray-100">
      {src ? (
        <Image src={src} alt={alt} fill sizes={sizes} className="object-cover" />
      ) : (
        <div className="flex h-full items-center justify-center text-xs text-gray-400">
          無圖片
        </div>
      )}
      {soldOut && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40">
          <span className="text-sm font-bold text-white">已售完</span>
        </div>
      )}
    </div>
  );
}
