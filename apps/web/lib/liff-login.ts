type LoginSdk = Pick<typeof import("@line/liff").default, "init" | "isLoggedIn" | "login" | "logout">;

const DEFAULT_LIFF_INIT_TIMEOUT_MS = 10_000;

export async function initializeLineLogin(
  liff: LoginSdk,
  liffId: string,
  timeoutMs = DEFAULT_LIFF_INIT_TIMEOUT_MS,
) {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      liff.init({ liffId, withLoginOnExternalBrowser: true }),
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => {
          reject(new Error("LINE 登入初始化逾時，請重新登入"));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

export async function continueLineLogin(
  liff: LoginSdk,
  resumeSession: () => Promise<unknown>,
  beforeRedirect: () => void,
) {
  if (liff.isLoggedIn()) {
    // A valid LINE login only needs an API session; do not log the user out.
    await resumeSession();
    return;
  }
  beforeRedirect();
  // Use the configured LIFF Endpoint URL, not an arbitrary current page URL.
  liff.login();
}

export function createLoginActions(deps: {
  initialize: () => Promise<LoginSdk>;
  initializationFailed: () => boolean;
  retrySession: () => Promise<unknown>;
  beforeRedirect: () => void;
  restart: () => void;
}) {
  let pending: Promise<unknown> | null = null;
  let redirecting = false;
  const run = (manual: boolean, forceRestart = false): Promise<unknown> => {
    if (pending) return pending;
    const task = Promise.resolve().then(async () => {
      if (deps.initializationFailed()) {
        deps.beforeRedirect();
        redirecting = true;
        // Start a new authorization flow, never initialize the failed callback again.
        deps.restart();
        return;
      }
      if (forceRestart) {
        const liff = await deps.initialize();
        if (liff.isLoggedIn()) liff.logout();
        deps.beforeRedirect();
        redirecting = true;
        deps.restart();
        return;
      }
      if (!manual) return deps.retrySession();
      const liff = await deps.initialize();
      return continueLineLogin(liff, deps.retrySession, () => {
        deps.beforeRedirect();
        redirecting = true;
      });
    });
    pending = task;
    void task.then(() => {
      if (!redirecting) pending = null;
    }, () => {
      redirecting = false;
      pending = null;
    });
    return task;
  };
  return {
    login: () => run(true),
    retry: () => run(false),
    restartLogin: () => run(true, true),
  };
}

export function liffRestartUrl(liffId: string): string {
  if (!liffId.trim()) throw new Error("缺少 LIFF ID，無法重新登入");
  return `https://liff.line.me/${encodeURIComponent(liffId)}`;
}
