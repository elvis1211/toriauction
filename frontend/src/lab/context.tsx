import { confirmAction } from "./confirm";
import { Context, type PortalCredentials } from "./store";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { Command, State } from "./domain";
import { labService, MOCK_MODE } from "./services/labService";
import { onSessionExpired } from "../services/api/httpClient";
import { useNow } from "../hooks/useNow";
export function LabProvider({ children }: { children: ReactNode }) {
  const wallNow = useNow();
  const [state, setState] = useState<State | null>(null),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [sessionExpired, setSessionExpired] = useState(false);
  const mounted = useRef(true);
  const offline = useRef(false);
  const loaded = useRef(false);
  useEffect(() => {
    mounted.current = true;
    const sync = () =>
      labService
        .snapshot()
        .then((s) => {
          if (mounted.current) {
            loaded.current = true;
            offline.current = false;
            setState(s);
            setError("");
          }
        })
        .catch((e) => {
          if (!mounted.current) return;
          // Once the app is loaded, a failed background poll must not replace the
          // whole UI (and discard form input); warn once and keep the last state.
          if (loaded.current) {
            if (!offline.current) {
              offline.current = true;
              setMessage(
                "Mất kết nối tới máy chủ; đang hiển thị dữ liệu cuối cùng và sẽ thử lại.",
              );
            }
            return;
          }
          setError(String(e.message));
        });
    void sync();
    // In Mock mode, interval drives local virtual clock tick.
    // In Real Mode, avoid hammering the backend every 1s: sync on mount, focus, and mutations.
    const timer = MOCK_MODE ? setInterval(() => void sync(), 1000) : null;
    const storage = MOCK_MODE ? () => void sync() : () => {};
    const onFocus = () => {
      if (document.visibilityState === "visible") void sync();
    };
    if (MOCK_MODE) window.addEventListener("storage", storage);
    window.addEventListener("visibilitychange", onFocus);
    return () => {
      mounted.current = false;
      if (timer) clearInterval(timer);
      if (MOCK_MODE) window.removeEventListener("storage", storage);
      window.removeEventListener("visibilitychange", onFocus);
    };
  }, []);
  useEffect(() => {
    return onSessionExpired(() => {
      if (!mounted.current) return;
      setSessionExpired(true);
      setState((prev) => (prev ? { ...prev, session: null } : prev));
    });
  }, []);
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(""), 4500);
    return () => clearTimeout(t);
  }, [message]);
  async function dispatch(c: Command) {
    setBusy(true);
    try {
      const out = await labService.command(c);
      setState(out.state);
      if (c.type === "login" || c.type === "logout") {
        setSessionExpired(false);
      }
      return out;
    } catch (e) {
      const m = e instanceof Error ? e.message : "Thao tác thất bại.";
      setMessage(m);
      throw e;
    } finally {
      setBusy(false);
    }
  }
  async function run(c: Command) {
    return (await dispatch(c)).result;
  }
  async function signIn(credentials: PortalCredentials) {
    const { state: signedIn } = await dispatch({ type: "login", ...credentials });
    const user = signedIn.users.find(({ id }) => id === signedIn.session);
    if (!user) throw new Error("Không tải được phiên đăng nhập. Vui lòng thử lại.");
    return user;
  }
  const isLandingPath =
    typeof window !== "undefined" && window.location.pathname === "/";
  if (error)
    return (
      <main
        className={isLandingPath ? "fatal" : "fatal washi-fatal-screen"}
        data-torii-theme={isLandingPath ? undefined : "washi"}
      >
        {!isLandingPath && <div className="washi-loading-mark" aria-hidden="true">鳥居</div>}
        <h1>Không thể tải dữ liệu hệ thống</h1>
        <p role="alert">{error}</p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
          <button className={isLandingPath ? "" : "washi-btn washi-btn-primary washi-btn-md"} onClick={async () => window.location.reload()}>
            Thử lại
          </button>
          {MOCK_MODE && (
            <button
              className={isLandingPath ? "" : "washi-btn washi-btn-outline washi-btn-md"}
              onClick={async () => {
                if (
                  await confirmAction(
                    "Đặt lại toàn bộ dữ liệu mô phỏng của Personal Lab?",
                  )
                )
                  void labService.reset().then(() => window.location.reload());
              }}
            >
              Đặt lại dữ liệu Lab
            </button>
          )}
        </div>
      </main>
    );
  if (!state)
    return (
      <div
        className={isLandingPath ? "loading" : "loading washi-loading-screen"}
        data-torii-theme={isLandingPath ? undefined : "washi"}
        role="status"
      >
        {!isLandingPath && <div className="washi-loading-mark" aria-hidden="true">鳥居</div>}
        <span>Đang tải không gian giao dịch Torii…</span>
      </div>
    );
  return (
    <Context.Provider
      value={{
        state,
        now: wallNow + state.offset,
        busy,
        sessionExpired,
        clearSessionExpired: () => setSessionExpired(false),
        run,
        signIn,
        notify: setMessage,
      }}
    >
      {children}
      {message && (
        <div className="toast" role="status">
          <span>{message}</span>
          <button
            aria-label="Đóng thông báo"
            onClick={async () => setMessage("")}
          >
            ×
          </button>
        </div>
      )}
    </Context.Provider>
  );
}
// Provider boundary supports Fast Refresh without recreating the shared Context.
