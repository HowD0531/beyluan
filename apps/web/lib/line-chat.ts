"use client";

/**
 * 把訂單／估價單以 Flex Message 傳到「使用者與官方帳號的聊天室」。
 *
 * 使用 liff.sendMessages()：訊息以使用者的身分送出，老闆在 LINE Official Account
 * Manager 的聊天室看得到並可直接回覆。限制：
 *   - LIFF app 需開啟 chat_message.write scope
 *   - 只能在 LINE App 內、從聊天室（例如圖文選單）開啟的 LIFF 頁面使用
 */
import { initializeLiff, isLiffDevelopment } from "./liff-session";
import { DELIVERY_LABELS, formatTwd } from "./format";
import type { Order, Quote } from "./types";

type Liff = Awaited<ReturnType<typeof initializeLiff>>;
type LiffMessages = Parameters<Liff["sendMessages"]>[0];

// ─── Flex Message 型別（只列出這裡用到的欄位） ───────────────────────────────

interface FlexText {
  type: "text";
  text: string;
  size?: "xxs" | "xs" | "sm" | "md" | "lg" | "xl";
  color?: string;
  weight?: "regular" | "bold";
  align?: "start" | "center" | "end";
  wrap?: boolean;
  flex?: number;
  margin?: "xs" | "sm" | "md" | "lg";
}

interface FlexSeparator {
  type: "separator";
  margin?: "sm" | "md" | "lg";
  color?: string;
}

interface FlexBox {
  type: "box";
  layout: "horizontal" | "vertical" | "baseline";
  contents: (FlexText | FlexSeparator | FlexBox)[];
  spacing?: "xs" | "sm" | "md" | "lg";
  paddingAll?: string;
  backgroundColor?: string;
  cornerRadius?: string;
}

export interface FlexMessage {
  type: "flex";
  altText: string;
  contents: {
    type: "bubble";
    size?: "kilo" | "mega" | "giga";
    header?: FlexBox;
    body?: FlexBox;
    footer?: FlexBox;
  };
}

// ─── 傳送 ───────────────────────────────────────────────────────────────────

export type SendToChatResult = { sent: true } | { sent: false; reason: string };

const CHAT_CONTEXT_TYPES = new Set(["utou", "group", "room"]);

export async function sendToLineChat(
  messages: FlexMessage[],
): Promise<SendToChatResult> {
  if (isLiffDevelopment()) {
    console.info("[LINE chat] 開發模式，不實際傳送：", messages);
    return { sent: false, reason: "開發模式不會傳送到 LINE 聊天室" };
  }

  try {
    const liff = await initializeLiff();
    const contextType = liff.getContext()?.type;
    if (!liff.isInClient() || !contextType || !CHAT_CONTEXT_TYPES.has(contextType)) {
      return {
        sent: false,
        reason: "請從 LINE 官方帳號聊天室開啟此頁面，才能自動傳送到聊天室",
      };
    }
    await liff.sendMessages(messages as unknown as LiffMessages);
    return { sent: true };
  } catch (error) {
    console.error("[LINE chat] sendMessages failed", error);
    return { sent: false, reason: "傳送到 LINE 聊天室失敗" };
  }
}

// ─── 訊息樣板 ────────────────────────────────────────────────────────────────

const HEADER_BG = "#111827";
const ACCENT = "#16A34A";
const BODY_BG = "#FAFAF9";
const TEXT_PRIMARY = "#1F2937";
const TEXT_SECONDARY = "#6B7280";
const BORDER = "#E5E7EB";
const MAX_ITEMS = 8;

function header(tag: string, title: string, serialNo: string): FlexBox {
  return {
    type: "box",
    layout: "vertical",
    backgroundColor: HEADER_BG,
    paddingAll: "20px",
    spacing: "sm",
    contents: [
      { type: "text", text: tag, color: ACCENT, size: "xxs", weight: "bold" },
      { type: "text", text: title, color: "#FFFFFF", size: "xl", weight: "bold" },
      { type: "text", text: serialNo, color: "#9CA3AF", size: "xs" },
    ],
  };
}

function row(label: string, value: string): FlexBox {
  return {
    type: "box",
    layout: "horizontal",
    spacing: "md",
    contents: [
      { type: "text", text: label, size: "sm", color: TEXT_SECONDARY, flex: 2 },
      {
        type: "text",
        text: value || "-",
        size: "sm",
        color: TEXT_PRIMARY,
        weight: "bold",
        align: "end",
        wrap: true,
        flex: 5,
      },
    ],
  };
}

function body(contents: FlexBox["contents"]): FlexBox {
  return {
    type: "box",
    layout: "vertical",
    backgroundColor: BODY_BG,
    paddingAll: "20px",
    spacing: "md",
    contents,
  };
}

function itemRow(item: Order["items"][number]): FlexBox {
  return {
    type: "box",
    layout: "horizontal",
    spacing: "md",
    contents: [
      {
        type: "text",
        text: `${item.productName} × ${item.quantity}`,
        size: "sm",
        color: TEXT_PRIMARY,
        wrap: true,
        flex: 5,
      },
      {
        type: "text",
        text: formatTwd(item.subtotal),
        size: "sm",
        color: TEXT_PRIMARY,
        align: "end",
        flex: 3,
      },
    ],
  };
}

const separator: FlexSeparator = { type: "separator", margin: "md", color: BORDER };

export function buildOrderChatMessage(order: Order): FlexMessage {
  const items = order.items.slice(0, MAX_ITEMS).map(itemRow);
  const hiddenCount = order.items.length - MAX_ITEMS;

  return {
    type: "flex",
    altText: `新訂單 ${order.orderNo}｜${formatTwd(order.totalAmount)}`,
    contents: {
      type: "bubble",
      size: "mega",
      header: header("NEW ORDER", "我下單了", order.orderNo),
      body: body([
        row("收件人", order.recipientName),
        row("電話", order.recipientPhone),
        row("取貨方式", DELIVERY_LABELS[order.deliveryType]),
        ...(order.deliveryAddress ? [row("地址", order.deliveryAddress)] : []),
        separator,
        ...items,
        ...(hiddenCount > 0
          ? [
              {
                type: "text",
                text: `另有 ${hiddenCount} 項商品`,
                size: "xs",
                color: TEXT_SECONDARY,
              } satisfies FlexText,
            ]
          : []),
        separator,
        ...(order.remark ? [row("備註", order.remark)] : []),
        row("訂單總額", formatTwd(order.totalAmount)),
      ]),
    },
  };
}

export function buildQuoteChatMessage(quote: Quote): FlexMessage {
  return {
    type: "flex",
    altText: `估價詢問 ${quote.quoteNo}｜${quote.itemName}`,
    contents: {
      type: "bubble",
      size: "mega",
      header: header("QUOTE REQUEST", "請幫我估價", quote.quoteNo),
      body: body([
        row("品名／型號", quote.itemName),
        row("數量", String(quote.quantity)),
        row(
          "期望價格",
          quote.expectedPrice === null ? "未填" : formatTwd(quote.expectedPrice),
        ),
        ...(quote.contactPhone ? [row("聯絡電話", quote.contactPhone)] : []),
        separator,
        { type: "text", text: "說明", size: "sm", color: TEXT_SECONDARY },
        { type: "text", text: quote.description, size: "sm", color: TEXT_PRIMARY, wrap: true },
      ]),
    },
  };
}
