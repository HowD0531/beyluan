"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useLiffStore } from "@/store/useLiffStore";
import {
  ensureLiffSession,
  retryLiffSession,
  loginToLiff,
} from "@/lib/liff-session";

/** 會用到會員 API（下單、估價、訂單）的頁面，需等 API session 建立才顯示。 */
const PROTECTED_PAGE = /^\/(cart|quote|orders)(\/|$)/;

export default function LiffAuthGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const {
    isLiffInitialized,
    isLineLoggedIn,
    isLoggedIn,
    sessionStatus,
    sessionError,
    profile,
  } = useLiffStore();
  const protectedPage = PROTECTED_PAGE.test(pathname);

  useEffect(() => {
    const unsubscribe = useLiffStore.subscribe((state, previous) => {
      if (
        previous.profile &&
        state.profile?.userId !== previous.profile.userId
      ) {
        // 換了 LINE 帳號：取消進行中的請求並清掉上一位會員的資料
        const filters = {
          predicate: (query: { queryKey: readonly unknown[] }) =>
            query.queryKey[0] === "liff",
        };
        void queryClient.cancelQueries(filters);
        queryClient.removeQueries(filters);
      }
    });
    const refresh = () => {
      void ensureLiffSession().catch(() => undefined);
    };
    refresh();
    window.addEventListener("focus", refresh);
    return () => {
      unsubscribe();
      window.removeEventListener("focus", refresh);
    };
  }, [queryClient]);

  // 分頁開著時，session 到期自動重新換發
  const expiresAt = useLiffStore((state) => state.session?.expiresAt);
  useEffect(() => {
    if (!expiresAt) return;
    const timeout = window.setTimeout(
      () => {
        void ensureLiffSession().catch(() => undefined);
      },
      Math.max(0, Date.parse(expiresAt) - Date.now() + 20),
    );
    return () => window.clearTimeout(timeout);
  }, [expiresAt]);

  // 所有頁面都要先 LINE 登入；受保護頁面另外要等 API session。
  if (!isLiffInitialized || !isLineLoggedIn || (protectedPage && !isLoggedIn)) {
    return (
      <div className="min-h-screen px-4 py-8">
        {sessionStatus === "idle" || sessionStatus === "loading" ? (
          <div
            className="mx-auto max-w-xl space-y-4"
            role="status"
            aria-label="正在確認登入狀態"
          >
            {Array.from({ length: 5 }, (_, index) => (
              <div
                key={index}
                className="flex animate-pulse items-center gap-4 rounded-lg bg-white p-3"
              >
                <div className="h-20 w-20 shrink-0 rounded-md bg-gray-100" />
                <div className="min-w-0 flex-1 space-y-3">
                  <div className="h-4 w-3/4 rounded bg-gray-100" />
                  <div className="h-3 w-1/2 rounded bg-gray-100" />
                  <div className="h-4 w-1/4 rounded bg-gray-100" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            <p className="text-center">{sessionError ?? "請使用 LINE 登入後繼續"}</p>
            <button
              className="mx-auto mt-4 block rounded-lg bg-brand-600 px-5 py-3 text-white"
              onClick={() => {
                void (
                  sessionStatus === "error" ? retryLiffSession() : loginToLiff()
                ).catch((error) => {
                  console.error("LIFF 登入失敗", error);
                  useLiffStore.setState({
                    sessionError: "暫時無法登入，請稍後重試",
                    sessionStatus: "error",
                  });
                });
              }}
            >
              {sessionStatus === "error" ? "重試" : "使用 LINE 登入"}
            </button>
          </>
        )}
      </div>
    );
  }

  return (
    <div key={protectedPage ? profile?.userId : "public"}>
      {!protectedPage &&
        (sessionStatus === "error" || sessionStatus === "anonymous") && (
          <div className="bg-amber-50 px-4 py-2 text-sm">
            {sessionError ?? "登入後可下單與查看訂單"}
            <button
              className="ml-3 underline"
              onClick={() => {
                void (
                  sessionStatus === "error" ? retryLiffSession() : loginToLiff()
                ).catch(() => undefined);
              }}
            >
              {sessionStatus === "error" ? "重試" : "登入"}
            </button>
          </div>
        )}
      {children}
    </div>
  );
}
