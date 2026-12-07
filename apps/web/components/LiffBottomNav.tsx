"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { IconType } from "react-icons";
import {
  LuClipboardList,
  LuReceipt,
  LuShoppingCart,
  LuStore,
} from "react-icons/lu";
import { useCartStore } from "@/store/useCartStore";

type NavItem = {
  href: string;
  label: string;
  icon: IconType;
  badge?: boolean;
};

const NAV_ITEMS: NavItem[] = [
  { href: "/shop", label: "商品", icon: LuStore },
  { href: "/cart", label: "購物車", icon: LuShoppingCart, badge: true },
  { href: "/quote", label: "估價", icon: LuClipboardList },
  { href: "/orders", label: "訂單", icon: LuReceipt },
];

export default function LiffBottomNav() {
  const pathname = usePathname();
  const totalItems = useCartStore((s) => s.totalItems());

  return (
    <nav className="safe-bottom fixed bottom-0 left-1/2 z-50 w-full max-w-md -translate-x-1/2 border-t border-gray-200 bg-white">
      <ul className="flex">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = pathname.startsWith(item.href);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-2 ${
                  isActive ? "text-brand-600" : "text-gray-400"
                }`}
              >
                <span className="relative text-xl">
                  <Icon className="text-xl" />
                  {item.badge && totalItems > 0 && (
                    <span className="absolute -top-1 -right-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-xs text-white">
                      {totalItems > 99 ? "99+" : totalItems}
                    </span>
                  )}
                </span>
                <span className="text-xs">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
