import axios, { AxiosHeaders, type InternalAxiosRequestConfig } from "axios";
import type { LiffSession } from "./liff-session-manager";
export function createLiffApiClient(deps: {
  baseURL: string;
  ensure: (rejectedToken?: string) => Promise<LiffSession | null>;
  state: () => {
    accessToken: string | null;
    profile: { userId: string } | null;
  };
  clear: () => void;
  development: () => boolean;
}) {
  type LiffRequest = InternalAxiosRequestConfig & {
    _liffRetried?: boolean;
    _lineUid?: string;
  };
  const liffApiClient = axios.create({ baseURL: deps.baseURL });
  liffApiClient.interceptors.request.use(async (config: LiffRequest) => {
    config._lineUid ??= deps.state().profile?.userId;
    const session = await deps.ensure();
    const lineUid = session?.member.lineUid ?? deps.state().profile?.userId;
    if (config._lineUid && config._lineUid !== lineUid)
      throw new Error("登入帳號已變更，請重新操作");
    config._lineUid = lineUid;
    const headers = AxiosHeaders.from(config.headers);
    if (session) headers.set("Authorization", `Bearer ${session.accessToken}`);
    else {
      headers.delete("Authorization");
    }
    config.headers = headers;
    return config;
  });
  liffApiClient.interceptors.response.use(
    (response) => {
      const owner = (response.config as LiffRequest)._lineUid;
      if (owner && owner !== deps.state().profile?.userId) {
        throw new Error("登入帳號已變更，請重新操作");
      }
      return response;
    },
    async (error: unknown) => {
      if (
        !axios.isAxiosError(error) ||
        error.response?.status !== 401 ||
        !error.config
      )
        throw error;
      const config = error.config as LiffRequest;
      if (config._lineUid !== deps.state().profile?.userId) throw error;
      if (config._liffRetried || deps.development()) {
        const sent = AxiosHeaders.from(config.headers).get("Authorization");
        if (deps.development() || sent === `Bearer ${deps.state().accessToken}`)
          deps.clear();
        throw error;
      }
      config._liffRetried = true;
      const sent = AxiosHeaders.from(config.headers).get("Authorization");
      await deps.ensure(
        typeof sent === "string" ? sent.replace(/^Bearer\s+/i, "") : undefined,
      );
      return liffApiClient.request(config);
    },
  );

  return liffApiClient;
}
