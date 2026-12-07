import axios, { type AxiosRequestConfig } from "axios";
import { siteConfig } from "@/config/site";

/** API 回應統一為 `{ data }`（見 API 的 ResponseEnvelopeInterceptor）。 */
export interface ApiEnvelope<T> {
  data: T;
}

export const apiClient = axios.create({
  baseURL: siteConfig.apiUrl,
});

export async function apiGet<T>(
  url: string,
  config?: AxiosRequestConfig,
): Promise<T> {
  const response = await apiClient.get<ApiEnvelope<T>>(url, config);
  return response.data.data;
}

export async function apiPost<TResponse, TBody = unknown>(
  url: string,
  body?: TBody,
  config?: AxiosRequestConfig<TBody>,
): Promise<TResponse> {
  const response = await apiClient.post<ApiEnvelope<TResponse>>(
    url,
    body,
    config,
  );
  return response.data.data;
}

export function getApiErrorMessage(
  error: unknown,
  fallbackMessage: string,
): string {
  if (axios.isAxiosError(error)) {
    const responseData = error.response?.data;

    if (responseData && typeof responseData === "object") {
      const body = responseData as Record<string, unknown>;

      if (typeof body.message === "string") {
        return body.message;
      }

      if (
        Array.isArray(body.message) &&
        body.message.every((item) => typeof item === "string")
      ) {
        return body.message.join("、");
      }
    }

    return fallbackMessage;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallbackMessage;
}

export function getLiffApiErrorMessage(
  error: unknown,
  fallbackMessage: string,
): string {
  if (!axios.isAxiosError(error)) {
    return fallbackMessage;
  }

  const status = error.response?.status;

  if (status === 401 || status === 403) {
    return "登入狀態已失效，請重新開啟頁面後再試一次";
  }

  if (status === 429) {
    return "目前使用人數較多，請稍後再試";
  }

  if (!error.response) {
    return "目前無法連線，請檢查網路後再試";
  }

  if (status && status >= 500) {
    return "系統暫時無法處理請求，請稍後再試";
  }

  return getApiErrorMessage(error, fallbackMessage);
}
