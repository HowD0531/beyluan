"use client";

import axios from "axios";
import { siteConfig } from "@/config/site";
import { apiPost } from "./api";
import { initializeLineLogin, createLoginActions, liffRestartUrl } from "./liff-login";
import { useLiffStore } from "@/store/useLiffStore";
import {
  createLiffSessionManager,
  type LiffSession,
} from "./liff-session-manager";

let initialization: Promise<typeof import("@line/liff").default> | null = null;
let initializationFailed = false;
export function initializeLiff() {
  if (!initialization) {
    initialization = import("@line/liff")
      .then(async ({ default: liff }) => {
        await initializeLineLogin(liff, siteConfig.liffId);
        useLiffStore.setState({
          isLiffInitialized: true,
          isLineLoggedIn: liff.isLoggedIn(),
        });
        return liff;
      })
      .catch((error) => {
        console.error("[LIFF] Initialization failed:", error);
        // Keep this rejected promise: retrying the same OAuth callback can reuse
        // mismatched code/verifier data. Only a user-initiated fresh entry recovers it.
        initializationFailed = true;
        useLiffStore.setState({
          isLiffInitialized: true,
          isLineLoggedIn: false,
        });
        throw error;
      });
  }
  return initialization;
}

export const isLiffDevelopment = () => siteConfig.env === "development";
const manager = createLiffSessionManager({
  storage: () => (typeof window === "undefined" ? null : window.sessionStorage),
  readLine: async () => {
    const liff = await initializeLiff();
    const isLineLoggedIn = liff.isLoggedIn();
    useLiffStore.setState({ isLineLoggedIn });
    if (!isLineLoggedIn) return null;
    const idToken = liff.getIDToken();
    // Used only to prevent reusing another account's stored session.
    // The backend independently verifies the raw ID token.
    const lineUid = liff.getDecodedIDToken()?.sub;
    return idToken && lineUid ? { idToken, lineUid } : null;
  },
  exchange: (idToken) =>
    apiPost<LiffSession>(
      "/auth/liff/session",
      { idToken },
      { timeout: 10_000 },
    ),
  rejected: (error) =>
    axios.isAxiosError(error) &&
    [400, 401, 403].includes(error.response?.status ?? 0),
  changed: (session, sessionStatus, sessionError) => {
    useLiffStore.setState({
      session,
      sessionStatus,
      sessionError: initializationFailed
        ? "LINE 登入未完成，請重新登入"
        : sessionError ?? null,
      accessToken: session?.accessToken ?? null,
      isLoggedIn: !!session,
      profile: session
        ? {
            userId: session.member.lineUid,
            displayName: session.member.displayName,
            pictureUrl: session.member.pictureUrl ?? undefined,
          }
        : null,
    });
  },
});

export function ensureLiffSession(rejectedToken?: string) {
  if (isLiffDevelopment()) {
    useLiffStore.setState({
      isLiffInitialized: true,
      isLineLoggedIn: true,
      isLoggedIn: true,
      sessionStatus: "ready",
      profile: { userId: "dev-user-001", displayName: "開發測試用戶" },
    });
    return Promise.resolve(null);
  }
  return manager.get(rejectedToken);
}
export const clearLiffSession = () => manager.clear();
const loginActions = createLoginActions({
  initialize: initializeLiff,
  initializationFailed: () => initializationFailed,
  retrySession: () => manager.retry(),
  beforeRedirect: () => {
    clearLiffSession();
    useLiffStore.setState({ isLineLoggedIn: false, sessionStatus: "loading" });
  },
  // Replace removes the failed callback (including code/state) from this history entry.
  // No callback parameters or tokens are copied into the fresh LIFF entry.
  restart: () => window.location.replace(liffRestartUrl(siteConfig.liffId)),
});
export const retryLiffSession = () =>
  isLiffDevelopment() ? ensureLiffSession() : loginActions.retry();
export const loginToLiff = () => {
  if (isLiffDevelopment()) return ensureLiffSession();
  const state = useLiffStore.getState();
  if (state.sessionStatus === "anonymous" && state.isLineLoggedIn) {
    return loginActions.restartLogin();
  }
  return loginActions.login();
};
