import { confirmAction } from "./confirm";
import { Component, useEffect } from "react";
import type { ReactNode, ErrorInfo } from "react";
import { useLocation } from "react-router-dom";
import { labService, MOCK_MODE } from "./services/labService";
export class SafetyBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(_error: Error, _info: ErrorInfo) {
    /* Avoid logging local demo credentials or personal input. */
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="fatal">
        <h1>Không thể hiển thị Personal Lab</h1>
        <p>
          Dữ liệu thử nghiệm có thể không tương thích. Bạn có thể tải lại hoặc
          khôi phục dữ liệu demo.
        </p>
        <button onClick={async () => location.reload()}>Tải lại</button>
        {MOCK_MODE && (
          <button
            onClick={async () => {
              if (
                await confirmAction(
                  "Đặt lại toàn bộ dữ liệu demo của Personal Lab?",
                )
              )
                void labService.reset().then(() => location.assign("/"));
            }}
          >
            Khôi phục dữ liệu demo
          </button>
        )}
      </main>
    );
  }
}
export function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  return null;
}
