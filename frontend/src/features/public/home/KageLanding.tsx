import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useUser } from "@/lab/store";
import { landingAccount } from "@/lab/landingSession";

const destinations = new Set([
  "/products",
  "/auctions",
  "/login",
  "/login/buyer",
  "/login/seller",
  "/register",
  "/register/buyer",
  "/register/seller",
  "/about",
  "/help",
  "/terms",
  "/policies",
  "/auction-rules",
  "/account",
  "/seller",
  "/staff",
  "/admin",
]);
export default function KageLanding() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [channel] = useState(() => crypto.randomUUID());
  const [fallback, setFallback] = useState(false);
  const navigate = useNavigate();
  const user = useUser();
  const account = landingAccount(user);
  const accountPath = account?.path;
  const syncSession = () =>
    frame.current?.contentWindow?.postMessage(
      { type: "nexus:session", channel, account },
      "*",
    );
  useEffect(() => {
    const sync = () =>
      frame.current?.contentWindow?.postMessage(
        {
          type: "nexus:session",
          channel,
          account: accountPath
            ? { path: accountPath, label: "Tài khoản của tôi ↗" }
            : null,
        },
        "*",
      );
    sync();
    function receive(event: MessageEvent) {
      // Opaque sandbox origin: trust this specific window/channel, never origin alone.
      if (
        event.source !== frame.current?.contentWindow ||
        event.origin !== "null"
      )
        return;
      const data = event.data;
      if (!data || data.channel !== channel) return;
      if (data.type === "nexus:host-ready") sync();
      if (data.type === "nexus:navigate" && destinations.has(data.path))
        navigate(
          accountPath && ["/login", "/register"].includes(data.path)
            ? accountPath
            : data.path,
        );
      if (data.type === "nexus:status") setFallback(data.status === "fallback");
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [channel, navigate, accountPath]);
  return (
    <main className="cinematic-landing" aria-label="Torii — trải nghiệm Kage">
      <Link className="skip-link" to="/products">
        Bỏ qua trải nghiệm, vào Marketplace
      </Link>
      <iframe
        ref={frame}
        className="cinematic-frame"
        title="Torii — Khám phá, mua sắm và đấu giá"
        src={`/landing-pages/kage-nexus.html?channel=${channel}`}
        sandbox="allow-scripts"
        referrerPolicy="no-referrer"
        onLoad={syncSession}
        onError={() => setFallback(true)}
      />
      {fallback && (
        <aside className="cinematic-fallback" role="status">
          Thiết bị chưa bật được WebGL.{" "}
          <Link to="/products">Vào Marketplace ↗</Link>
          <Link to="/landing-fallback">Xem giao diện đơn giản</Link>
        </aside>
      )}
    </main>
  );
}
