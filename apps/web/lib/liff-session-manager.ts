export interface LiffSession {
  accessToken: string;
  expiresAt: string;
  member: {
    id: string;
    lineUid: string;
    displayName: string;
    pictureUrl: string | null;
  };
}

export type SessionStatus =
  | "idle"
  | "loading"
  | "ready"
  | "anonymous"
  | "error";
export class LiffLoginRequired extends Error {}
const STORAGE_KEY = "bl.liff.session.v1";

export function validSession(value: unknown): value is LiffSession {
  if (!value || typeof value !== "object") return false;
  const s = value as LiffSession;
  return (
    typeof s.accessToken === "string" &&
    !!s.accessToken &&
    typeof s.expiresAt === "string" &&
    Number.isFinite(Date.parse(s.expiresAt)) &&
    !!s.member &&
    typeof s.member.id === "string" &&
    !!s.member.id &&
    typeof s.member.lineUid === "string" &&
    !!s.member.lineUid &&
    typeof s.member.displayName === "string" &&
    (s.member.pictureUrl === null || typeof s.member.pictureUrl === "string")
  );
}

export function createLiffSessionManager(deps: {
  storage: () => Pick<Storage, "getItem" | "setItem" | "removeItem"> | null;
  readLine: () => Promise<{ idToken: string; lineUid: string } | null>;
  exchange: (idToken: string) => Promise<LiffSession>;
  rejected: (error: unknown) => boolean;
  changed: (
    session: LiffSession | null,
    status: SessionStatus,
    error?: string,
  ) => void;
  now?: () => number;
}) {
  let current: LiffSession | null = null;
  let pending: Promise<LiffSession> | null = null;
  let generation = 0;
  let blocked: Error | null = null;
  const now = deps.now ?? Date.now;
  const save = (session: LiffSession | null) => {
    try {
      if (session)
        deps.storage()?.setItem(STORAGE_KEY, JSON.stringify(session));
      else deps.storage()?.removeItem(STORAGE_KEY);
    } catch {
      /* In-memory sessions still work when storage is unavailable. */
    }
  };
  const restore = () => {
    try {
      const value: unknown = JSON.parse(
        deps.storage()?.getItem(STORAGE_KEY) ?? "null",
      );
      return validSession(value) ? value : null;
    } catch {
      return null;
    }
  };
  const clear = () => {
    generation++;
    pending = null;
    current = null;
    blocked = new LiffLoginRequired("請使用 LINE 重新登入");
    save(null);
    deps.changed(null, "anonymous", blocked.message);
  };
  const get = (rejectedToken?: string): Promise<LiffSession> => {
    if (pending) return pending;
    if (blocked) return Promise.reject(blocked);
    const version = generation;
    deps.changed(current, "loading");
    const work = (async () => {
      try {
        const line = await deps.readLine();
        if (version !== generation)
          throw new LiffLoginRequired("登入狀態已變更");
        if (!line) throw new LiffLoginRequired("請使用 LINE 登入後繼續");
        const cached = current ?? restore();
        if (cached && cached.member.lineUid !== line.lineUid) {
          current = null;
          save(null);
          deps.changed(null, "loading");
        }
        if (
          cached &&
          cached.member.lineUid === line.lineUid &&
          Date.parse(cached.expiresAt) > now() &&
          cached.accessToken !== rejectedToken
        ) {
          current = cached;
        } else {
          const session = await deps.exchange(line.idToken);
          if (version !== generation)
            throw new LiffLoginRequired("登入狀態已變更");
          if (
            !validSession(session) ||
            session.member.lineUid !== line.lineUid ||
            Date.parse(session.expiresAt) <= now()
          ) {
            throw new LiffLoginRequired("登入資料不一致，請重新登入");
          }
          current = session;
          save(session);
        }
        deps.changed(current, "ready");
        return current;
      } catch (error) {
        if (version === generation) {
          current = null;
          save(null);
          const loginRequired =
            error instanceof LiffLoginRequired || deps.rejected(error);
          blocked = loginRequired
            ? new LiffLoginRequired("登入已失效，請使用 LINE 重新登入")
            : new Error("暫時無法建立登入狀態，請稍後重試");
          deps.changed(
            null,
            loginRequired ? "anonymous" : "error",
            blocked.message,
          );
        }
        throw error;
      }
    })();
    pending = work.finally(() => {
      if (version === generation) pending = null;
    });
    return pending;
  };
  return {
    get,
    clear,
    retry: () => {
      blocked = null;
      return get();
    },
  };
}
