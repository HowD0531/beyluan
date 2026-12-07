"use client";

import type { AxiosRequestConfig } from "axios";
import { createLiffApiClient } from "./liff-http-client";
import { siteConfig } from "@/config/site";
import { type ApiEnvelope } from "./api";
import {
  clearLiffSession,
  ensureLiffSession,
  isLiffDevelopment,
} from "./liff-session";
import { useLiffStore } from "@/store/useLiffStore";

/** 會員 API 用的 client：自動帶 LIFF JWT，401 時重新換發一次。 */
export const liffApiClient = createLiffApiClient({
  baseURL: siteConfig.apiUrl,
  ensure: ensureLiffSession,
  state: useLiffStore.getState,
  clear: clearLiffSession,
  development: isLiffDevelopment,
});

export async function liffApiGet<T>(
  url: string,
  config?: AxiosRequestConfig,
): Promise<T> {
  return (await liffApiClient.get<ApiEnvelope<T>>(url, config)).data.data;
}

export async function liffApiPost<T, B = unknown>(
  url: string,
  body?: B,
  config?: AxiosRequestConfig<B>,
): Promise<T> {
  return (await liffApiClient.post<ApiEnvelope<T>>(url, body, config)).data
    .data;
}
