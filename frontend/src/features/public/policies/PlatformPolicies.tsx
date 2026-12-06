import { useEffect, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { policyApi, type PolicyDocumentDTO } from "../../../services/api/policyApi";
import { WashiErrorState, WashiLoadingState } from "../../../shared/ui/WashiStateViews";

type PolicyViewProps = {
  defaultPolicyCode?: string;
  renderAfterPolicy?: (policy: PolicyDocumentDTO) => ReactNode;
};

export function PlatformPolicies({ defaultPolicyCode, renderAfterPolicy }: PolicyViewProps = {}) {
  const { hash } = useLocation();
  const [policies, setPolicies] = useState<PolicyDocumentDTO[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    policyApi.getAllPolicies().then(({ data }) => {
      if (!active) return;
      setPolicies(data ?? []);
      setStatus("ready");
    }).catch(() => {
      if (active) {
        setPolicies([]);
        setStatus("error");
      }
    });
    return () => { active = false; };
  }, [retry]);

  const requested = hash.slice(1) || defaultPolicyCode;
  const current = requested ? policies.find((p) => p.policyCode === requested) : policies[0];

  const renderPolicyMarkdown = (content?: string) => {
    if (!content) return null;
    const normalized = content
      .replace(/\\r\\n/g, "\n")
      .replace(/\\n/g, "\n")
      .replace(/\\t/g, "  ")
      .replace(/([^\n])\s*(#{1,3}\s+)/g, "$1\n\n$2")
      .replace(/([^\n])\s*(-\s+)/g, "$1\n$2")
      .replace(/([^\n])\s*(\d+\.\s+)/g, "$1\n$2");
    const lines = normalized.split("\n");
    const nodes: ReactNode[] = [];
    let buffer: string[] = [];

    const flush = (key: number) => {
      if (buffer.length > 0) {
        nodes.push(
          <p key={`p-${key}`} className="washi-policy-p">
            {buffer.join(" ")}
          </p>,
        );
        buffer = [];
      }
    };

    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) {
        flush(idx);
        return;
      }
      if (trimmed.startsWith("# ")) {
        flush(idx);
        nodes.push(
          <h2 key={`h1-${idx}`} className="washi-policy-h1">
            {trimmed.replace("# ", "")}
          </h2>,
        );
      } else if (trimmed.startsWith("## ")) {
        flush(idx);
        nodes.push(
          <h3 key={`h2-${idx}`} className="washi-policy-h2">
            {trimmed.replace("## ", "")}
          </h3>,
        );
      } else if (trimmed.startsWith("### ")) {
        flush(idx);
        nodes.push(
          <h4 key={`h3-${idx}`} className="washi-policy-h3">
            {trimmed.replace("### ", "")}
          </h4>,
        );
      } else if (trimmed.startsWith("- ")) {
        flush(idx);
        nodes.push(
          <li key={`li-${idx}`} className="washi-policy-li" style={{ listStyle: "disc" }}>
            {trimmed.replace("- ", "")}
          </li>,
        );
      } else if (/^\d+\.\s/.test(trimmed)) {
        flush(idx);
        nodes.push(
          <li key={`oli-${idx}`} className="washi-policy-li" style={{ listStyle: "decimal" }}>
            {trimmed.replace(/^\d+\.\s/, "")}
          </li>,
        );
      } else {
        buffer.push(trimmed);
      }
    });
    flush(lines.length);
    return nodes;
  };

  return (
    <main className="washi-editorial-page">
      <div className="washi-auth-head" style={{ marginBottom: 0 }}>
        <span className="washi-micro-label">VĂN BẢN CHÍNH THỨC · TORII</span>
        <h1>Chính sách Torii</h1>
        <p>Các điều khoản sử dụng và quy chế đang có hiệu lực do hệ thống ban hành.</p>
      </div>

      {status === "loading" && <WashiLoadingState label="Đang tải chính sách…" />}
      {status === "error" && (
        <WashiErrorState
          message="Không thể tải chính sách hiện hành."
          onRetry={() => {
            setStatus("loading");
            setRetry((n) => n + 1);
          }}
        />
      )}
      {status === "ready" && !current && (
        <p className="notice">Tài liệu chưa có hoặc không thuộc phạm vi của tài khoản.</p>
      )}
      {status === "ready" && current && (
        <>
          <nav className="filter-row" aria-label="Danh mục chính sách" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {policies.map((p) => (
              <a
                className="chip"
                key={p.id}
                href={`#${p.policyCode}`}
                aria-current={p.id === current.id ? "page" : undefined}
              >
                {p.title}
              </a>
            ))}
          </nav>

          <article className="washi-policy-article">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
              <h2 style={{ margin: 0, fontSize: "1.35rem" }}>{current.title}</h2>
              {current.latestVersionTag ? (
                <span className="washi-badge washi-badge-neutral" style={{ fontFamily: "var(--font-washi-mono)" }}>
                  Phiên bản {current.latestVersionTag}
                </span>
              ) : null}
            </div>
            {current.latestVersionTag && current.latestContentMd ? (
              renderPolicyMarkdown(current.latestContentMd)
            ) : (
              <p className="notice">Tài liệu đang chờ công bố bản có hiệu lực.</p>
            )}
          </article>
          {renderAfterPolicy?.(current)}
        </>
      )}
    </main>
  );
}
