import { useEffect, useState, type FormEvent } from "react";
import { request } from "../../services/api/httpClient";
import { policyApi, type PolicyDocumentDTO } from "../../services/api/policyApi";
import type { ApiResponse } from "../../services/api/auctionApi";
import { useUser } from "../../lab/store";

type Action = "SUBMIT" | "APPROVE" | "PUBLISH";
type Version = {
  tag: string;
  content: string;
  status: string;
  draftedBy?: string;
  approvedBy?: string;
  approvalNotes?: string;
  publishedAt?: string;
};
const labels: Record<string, string> = {
  DRAFT: "Bản nháp", PENDING_APPROVAL: "Chờ phê duyệt", APPROVED: "Đã duyệt, chờ công bố",
  CURRENT: "Đang có hiệu lực", SUPERSEDED: "Đã được thay thế", HISTORICAL: "Bản lưu lịch sử",
};
const actions: Record<Action, string> = {
  SUBMIT: "Gửi phê duyệt", APPROVE: "Phê duyệt", PUBLISH: "Công bố",
};
const versionPath = (code: string) => "/admin/policies/" + encodeURIComponent(code) + "/versions";

export function PolicyWorkspace() {
  const user = useUser();
  const [docs, setDocs] = useState<PolicyDocumentDTO[]>([]);
  const [code, setCode] = useState("");
  const [versions, setVersions] = useState<Version[]>([]);
  const [tag, setTag] = useState("");
  const [content, setContent] = useState("");
  const [notes, setNotes] = useState("");
  const [confirmPublish, setConfirmPublish] = useState<string>();
  const [load, setLoad] = useState<"loading" | "ready" | "error">("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [reload, setReload] = useState(0);
  const [refreshDocs, setRefreshDocs] = useState(0);

  useEffect(() => {
    let active = true;
    policyApi.getAllPolicies().then(({data}) => {
      if (!active) return;
      setDocs(data ?? []);
      setCode(current => current || data?.[0]?.policyCode || "");
      if (!data?.length) setLoad("ready");
    }).catch(() => { if (active) setLoad("error"); });
    return () => { active = false; };
  }, [refreshDocs]);

  useEffect(() => {
    if (!code) return;
    let active = true;
    request<ApiResponse<Version[]>>("GET", versionPath(code)).then(({data}) => {
      if (!active) return;
      setVersions(data ?? []);
      setLoad("ready");
    }).catch(() => { if (active) setLoad("error"); });
    return () => { active = false; };
  }, [code, reload]);

  async function mutate(path: string, data: unknown, success: string) {
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await request("POST", path, data);
      setConfirmPublish(undefined);
      setMessage(success);
      setReload(value => value + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể cập nhật phiên bản.");
    } finally {
      setBusy(false);
    }
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    await mutate(versionPath(code), {tag: tag.trim(), content}, "Đã lưu bản nháp.");
  }

  return <section className="washi-ops-card panel" aria-labelledby="policy-management-title" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
    <h2 id="policy-management-title" style={{ margin: 0 }}>Chính sách Torii</h2>
    <div style={{ display: "flex", flexDirection: "column", gap: 6, maxWidth: 420 }}>
      <label htmlFor="policy-document" className="washi-label">Văn bản</label>
      <select id="policy-document" className="washi-select" value={code} disabled={busy} onChange={e => {
        setLoad("loading"); setCode(e.target.value); setTag(""); setContent(""); setNotes("");
        setVersions([]); setError(""); setMessage(""); setConfirmPublish(undefined);
      }}>
        {docs.map(doc => <option key={doc.id} value={doc.policyCode}>{doc.title}</option>)}
      </select>
    </div>
    {load === "loading" && <p role="status">Đang tải chính sách…</p>}
    {load === "error" && <div role="alert">
      <p>Không thể tải chính sách.</p>
      <button type="button" onClick={() => {
        setLoad("loading"); if (code) setReload(x => x + 1); else setRefreshDocs(x => x + 1);
      }}>Thử lại</button>
    </div>}
    {message && <p role="status">{message}</p>}
    {error && <p role="alert">{error}</p>}
    {load === "ready" && code && <>
      <form onSubmit={save} aria-label="Soạn phiên bản" style={{display: "grid", gap: 12, maxWidth: "70ch"}}>
        <h3>Soạn phiên bản</h3>
        <label htmlFor="policy-tag">Mã phiên bản</label>
        <input id="policy-tag" value={tag} onChange={e => setTag(e.target.value)}
          required pattern="[A-Za-z0-9][A-Za-z0-9._-]{0,19}" maxLength={20} />
        <label htmlFor="policy-text">Nội dung văn bản</label>
        <textarea id="policy-text" rows={9} value={content} onChange={e => setContent(e.target.value)} required />
        <button className="button" disabled={busy}>Lưu bản nháp</button>
      </form>
      <h3>Các phiên bản</h3>
      {!versions.some(version => version.status === "CURRENT") && <p>Chưa có phiên bản công bố đang có hiệu lực.</p>}
      {versions.map(version => {
        const ownDraft = version.draftedBy === user?.id;
        const action = version.status === "DRAFT" && ownDraft ? "SUBMIT"
          : version.status === "PENDING_APPROVAL" && !ownDraft ? "APPROVE"
          : version.status === "APPROVED" && version.approvedBy === user?.id ? "PUBLISH" : undefined;
        return <details key={version.tag} style={{paddingBlock: 12, borderBottom: "1px solid var(--line)"}}>
          <summary>{version.tag} · {labels[version.status] ?? version.status}</summary>
          <p style={{whiteSpace: "pre-wrap", overflowWrap: "anywhere", maxWidth: "70ch"}}>{version.content}</p>
          {version.approvalNotes && <p>Căn cứ phê duyệt: {version.approvalNotes}</p>}
          {version.publishedAt && <p>Ngày công bố: {new Date(version.publishedAt).toLocaleString("vi-VN")}</p>}
          {version.status === "DRAFT" && ownDraft && <button type="button" onClick={() => {
            setTag(version.tag); setContent(version.content); document.getElementById("policy-tag")?.focus();
          }}>Sửa bản nháp</button>}
          {action === "APPROVE" && <label style={{display: "block"}}>
            Căn cứ phê duyệt
            <textarea value={notes} onChange={e => setNotes(e.target.value)} maxLength={2000} />
          </label>}
          {action && <button type="button" className="button" disabled={busy || (action === "APPROVE" && !notes.trim())}
            onClick={() => {
              if (action === "PUBLISH" && confirmPublish !== version.tag) {
                setConfirmPublish(version.tag);
                return;
              }
              void mutate(versionPath(code) + "/" + encodeURIComponent(version.tag) + "/transition",
                {action, notes: action === "APPROVE" ? notes : undefined}, "Đã cập nhật phiên bản " + version.tag + ".");
            }}>{action === "PUBLISH" && confirmPublish === version.tag ? "Xác nhận công bố" : actions[action]}</button>}
          {action === "PUBLISH" && confirmPublish === version.tag && <p>Phiên bản này sẽ có hiệu lực ngay sau khi công bố.</p>}
        </details>;
      })}
    </>}
  </section>;
}
