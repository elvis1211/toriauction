import { API_BASE_URL } from "../config";
import { ApiError, defaultMessage } from "../apiError";

export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export function toQuery(
  params?: Record<string, string | number | undefined>,
): string {
  if (!params) return "";
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export async function parseBody(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export function messageFrom(data: unknown): string | null {
  if (data && typeof data === "object") {
    const d = data as Record<string, unknown>;
    if (typeof d.message === "string") return d.message;
    if (typeof d.error === "string") return d.error;
  }
  return typeof data === "string" && data.length < 200 ? data : null;
}

let inMemoryAccessToken: string | null = null;
type SessionExpiredListener = () => void;
const sessionExpiredListeners = new Set<SessionExpiredListener>();

export function onSessionExpired(listener: SessionExpiredListener): () => void {
  sessionExpiredListeners.add(listener);
  return () => {
    sessionExpiredListeners.delete(listener);
  };
}

function notifySessionExpired() {
  for (const listener of sessionExpiredListeners) {
    try {
      listener();
    } catch {
      // Listener errors must not break request error propagation.
    }
  }
}

export function setAccessToken(token: string | null) {
  inMemoryAccessToken = token;
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

let refreshing: Promise<boolean> | null = null;

/** Upper bound for one Backend round trip. */
export const REQUEST_TIMEOUT_MS = 30_000;

function renewSession(path: "/auth/refresh" | "/auth/session"): Promise<boolean> {
  if (refreshing) return refreshing;

  const renew = async () => {
    const previousToken = getAccessToken();
    let accessToken: string | null = null;
    try {
      const response = await fetch(`${API_BASE_URL}${path}`, {
        method: "POST",
        credentials: "include",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (response.ok) {
        const body = (await response.json()) as { data?: { accessToken?: string } };
        accessToken = body?.data?.accessToken ?? null;
      }
    } catch {
      // A failed restore leaves a browser without a valid access token anonymous.
    }
    if (getAccessToken() === previousToken) setAccessToken(accessToken);
    return Boolean(getAccessToken());
  };
  const start = async () => {
    // The browser's refresh cookie is shared across tabs, so rotate it one tab at a time.
    const locks = globalThis.navigator?.locks;
    return locks ? await locks.request("torii.auth.renew", renew) : renew();
  };
  refreshing = start().finally(() => { refreshing = null; });
  return refreshing;
}

export function refreshOnce(): Promise<boolean> {
  return renewSession("/auth/refresh");
}

export function restoreSession(): Promise<boolean> {
  return renewSession("/auth/session");
}

export async function request<T>(
  method: Method,
  path: string,
  body?: unknown,
  headers?: Record<string, string>,
  retried = false,
): Promise<T> {
  const isForm = body instanceof FormData;

  // Without a deadline a stalled Backend leaves the UI "busy" forever.
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      credentials: "include",
      signal: controller.signal,
      // FormData: để trình duyệt tự đặt Content-Type (kèm boundary) — không stringify
      headers: {
        ...(body !== undefined && !isForm
          ? { "Content-Type": "application/json" }
          : {}),
        ...(inMemoryAccessToken ? { Authorization: `Bearer ${inMemoryAccessToken}` } : {}),
        ...headers,
      },
      body:
        body === undefined
          ? undefined
          : isForm
            ? (body as FormData)
            : JSON.stringify(body),
    });
  } catch {
    clearTimeout(timer);
    throw new ApiError(
      0,
      timedOut
        ? "Máy chủ phản hồi quá lâu. Kết quả thao tác chưa được xác nhận; hãy tải lại dữ liệu trước khi thử lại."
        : defaultMessage(0),
    );
  }

  // Access token hết hạn -> thử refresh 1 lần (bỏ qua các endpoint auth, trừ /auth/me)
  const canRefresh = !path.startsWith("/auth/") || path.startsWith("/auth/me");
  if (res.status === 401 && canRefresh && !retried) {
    clearTimeout(timer);
    const hadSession = Boolean(inMemoryAccessToken);
    if (await refreshOnce())
      return request<T>(method, path, body, headers, true);
    if (hadSession) {
      setAccessToken(null);
      notifySessionExpired();
    }
  }

  let data: unknown;
  try {
    data = await parseBody(res);
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) {
    let code: string | undefined;
    let fieldErrors: Record<string, string> | undefined;
    if (data && typeof data === "object") {
      const d = data as Record<string, unknown>;
      if (typeof d.code === "string") code = d.code;
      if (
        d.details &&
        typeof d.details === "object" &&
        !Array.isArray(d.details)
      ) {
        fieldErrors = d.details as Record<string, string>;
      }
    }
    throw new ApiError(
      res.status,
      messageFrom(data) ?? defaultMessage(res.status),
      code,
      fieldErrors,
    );
  }
  return data as T;
}
