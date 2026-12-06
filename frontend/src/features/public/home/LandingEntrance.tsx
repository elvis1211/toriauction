import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import KageLanding from "./KageLanding";

const KEY = "torii.entrance.v1";
export default function LandingEntrance() {
  const [entered, setEntered] = useState(() => {
    if (new URLSearchParams(location.search).get("entrance") === "1")
      return false;
    try {
      return sessionStorage.getItem(KEY) === "entered";
    } catch {
      return false;
    }
  });
  const [opening, setOpening] = useState(false);
  const [channel] = useState(() => crypto.randomUUID());
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (
        event.source !== frame.current?.contentWindow ||
        event.origin !== "null" ||
        event.data?.channel !== channel
      )
        return;
      if (event.data.type === "nexus:gate-opening") setOpening(true);
      if (event.data.type === "nexus:gate-entered") {
        try {
          sessionStorage.setItem(KEY, "entered");
        } catch {
          /* Presentation must work without storage. */
        }
        setEntered(true);
      }
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [channel]);
  return (
    <div className="entrance-stage">
      {(entered || opening) && (
        <div inert={!entered} style={{ height: "100%" }}>
          <KageLanding />
        </div>
      )}
      {!entered && (
        <>
          <Link className="skip-link" to="/products">
            Bỏ qua cổng, vào Marketplace
          </Link>
          <iframe
            ref={frame}
            className="entrance-frame"
            title="Cổng Torii — Bước vào Torii"
            src={`/landing-pages/torii-entrance.html?channel=${channel}`}
            sandbox="allow-scripts"
            referrerPolicy="no-referrer"
          />
        </>
      )}
    </div>
  );
}
