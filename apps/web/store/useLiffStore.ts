"use client";

import { create } from "zustand";
import type { LiffSession, SessionStatus } from "@/lib/liff-session-manager";

export interface LiffProfile {
  userId: string;
  displayName: string;
  pictureUrl?: string;
  statusMessage?: string;
}

interface LiffStore {
  session: LiffSession | null;
  sessionStatus: SessionStatus;
  sessionError: string | null;
  isLiffInitialized: boolean;
  /** LINE login controls entry; isLoggedIn below represents the API session. */
  isLineLoggedIn: boolean;
  isLoggedIn: boolean;
  profile: LiffProfile | null;
  accessToken: string | null;
  setInitialized: (initialized: boolean) => void;
  setLoggedIn: (loggedIn: boolean) => void;
  setProfile: (profile: LiffProfile | null) => void;
  setAccessToken: (token: string | null) => void;
}

export const useLiffStore = create<LiffStore>((set) => ({
  session: null,
  sessionStatus: "idle",
  sessionError: null,
  isLiffInitialized: false,
  isLineLoggedIn: false,
  isLoggedIn: false,
  profile: null,
  accessToken: null,
  setInitialized: (initialized) => set({ isLiffInitialized: initialized }),
  setLoggedIn: (loggedIn) => set({ isLoggedIn: loggedIn }),
  setProfile: (profile) => set({ profile }),
  setAccessToken: (token) => set({ accessToken: token }),
}));
