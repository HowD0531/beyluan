// 對應 API 回傳的資料形狀（金額已由 API 轉為 number）

export interface Category {
  id: string;
  name: string;
}

export interface Product {
  id: string;
  categoryId: string | null;
  name: string;
  description: string | null;
  price: number;
  images: string[];
  /** null 代表不追蹤庫存 */
  stock: number | null;
}

export type DeliveryType = "PICKUP" | "DELIVERY";

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "SHIPPED"
  | "COMPLETED"
  | "CANCELLED";

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface Order {
  id: string;
  orderNo: string;
  status: OrderStatus;
  deliveryType: DeliveryType;
  recipientName: string;
  recipientPhone: string;
  deliveryAddress: string | null;
  remark: string | null;
  subtotal: number;
  totalAmount: number;
  createdAt: string;
  items: OrderItem[];
}

export interface CreateOrderRequest {
  items: { productId: string; quantity: number }[];
  deliveryType: DeliveryType;
  recipientName: string;
  recipientPhone: string;
  deliveryAddress?: string;
  remark?: string;
}

export type QuoteStatus = "PENDING" | "QUOTED" | "ACCEPTED" | "CLOSED";

export interface Quote {
  id: string;
  quoteNo: string;
  status: QuoteStatus;
  itemName: string;
  description: string;
  quantity: number;
  expectedPrice: number | null;
  contactPhone: string | null;
  quotedPrice: number | null;
  createdAt: string;
}

export interface CreateQuoteRequest {
  itemName: string;
  description: string;
  quantity: number;
  expectedPrice?: number;
  contactPhone?: string;
}
