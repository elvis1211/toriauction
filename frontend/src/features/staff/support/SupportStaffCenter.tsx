import { paginate } from "../../../shared/presentation/pagination";
import { PageNavigation } from "../../../shared/ui/PageNavigation";
import { TableScroll } from "../../../shared/ui/TableScroll";
import { StatusBadge } from "../../../shared/ui";
import { mapOrderShipping, mapReturnLifecycleStatus, mapTaskTypeLabel } from "../../../shared/presentation/statusMapper";
import { useState, useEffect, useCallback } from "react";
import { useLab, useUser } from "../../../lab/store";
import { Badge, money, PageHead, Modal, labels } from "../../../lab/ui";
import { sprintBApi, type StaffTaskDTO, type StaffGroupStatsDTO } from "../../../services/api/sprintBApi";
import { orderApi, resolveOrderCode, type ReturnResponseDTO, type OrderResponseDTO } from "../../../services/api/orderApi";
import { MOCK_MODE } from "../../../lab/services/labService";

function canClaimTask(task?: StaffTaskDTO) {
  return task && ["PENDING", "RELEASED", "EXPIRED"].includes(task.status);
}

export function SupportStaffCenter() {
  const { notify } = useLab();
  const u = useUser();

  const [tab, setTab] = useState<"returns" | "orders" | "tasks">("returns");
  const [returnsList, setReturnsList] = useState<ReturnResponseDTO[]>([]);
  const [orders, setOrders] = useState<OrderResponseDTO[]>([]);
  const [lookupPage, setLookupPage] = useState(1);
  const [lookupSearch, setLookupSearch] = useState("");
  const orderById = new Map(orders.map(order => [order.id, order]));
  const [tasks, setTasks] = useState<StaffTaskDTO[]>([]);
  const [stats, setStats] = useState<StaffGroupStatsDTO | null>(null);
  const [loading, setLoading] = useState<boolean>(!MOCK_MODE);
  const [workingId, setWorkingId] = useState<string | null>(null);

  const [reviewTarget, setReviewTarget] = useState<ReturnResponseDTO | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [staffNote, setStaffNote] = useState("");
  const [modalError, setModalError] = useState("");

  const hasPermission = u?.groups?.includes("SUPPORT") === true;

  const loadData = useCallback(async () => {
    if (MOCK_MODE) return;
    setLoading(true);
    setLoadError(false);
    try {
      const [retRes, ordRes, taskRes, statRes] = await Promise.allSettled([
        orderApi.staffGetSupportReturns(),
        orderApi.staffGetSupportOrders(),
        sprintBApi.getStaffGroupTasks("SUPPORT"),
        sprintBApi.getStaffGroupStats("SUPPORT"),
      ]);

      if ([retRes, ordRes, taskRes, statRes].some(result => result.status === "rejected")) setLoadError(true);
      if (retRes.status === "fulfilled") setReturnsList(retRes.value?.data || []);
      if (ordRes.status === "fulfilled") setOrders(ordRes.value?.data || []);
      if (taskRes.status === "fulfilled") setTasks(taskRes.value);
      if (statRes.status === "fulfilled") setStats(statRes.value);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const canReview = (id: string) => tasks.some(t => t.resourceId === id && t.taskType === "RETURN_REVIEW" && t.assignedTo === u?.id && (t.status === "IN_PROGRESS" || t.status === "REASSIGNED") && Date.parse(t.leaseExpiresAt ?? "") > Date.now());

  async function changeAssignment(taskId: string, action: "claim" | "release") {
    try {
      if (action === "claim") await sprintBApi.claimTask(taskId);
      else await sprintBApi.releaseTask(taskId, "Trả lại hàng đợi");
      notify(action === "claim" ? "Đã nhận nhiệm vụ." : "Đã trả nhiệm vụ.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Không thể cập nhật nhiệm vụ.");
    }
    await loadData();
  }

  const requestedReturns = returnsList.filter((r) => r.status === "REQUESTED");
  const approvedWaitingReceipt = returnsList.filter((r) => r.status === "APPROVED");
  const resolvedReturns = returnsList.filter((r) => r.status === "RECEIVED" || r.status === "REFUNDED" || r.status === "REJECTED");

  const handleReviewReturn = async (approve: boolean) => {
    if (!reviewTarget || !canReview(reviewTarget.id)) return;
    if (staffNote.trim().length < 5) {
      setModalError("Vui lòng nhập ghi chú xử lý tối thiểu 5 ký tự.");
      return;
    }
    setWorkingId(reviewTarget.id);
    setModalError("");
    try {
      await orderApi.staffReviewSupportReturn(reviewTarget.id, approve, staffNote.trim());
      notify(approve ? "Đã duyệt trả hàng. Đang chờ xác nhận nhận lại hiện vật." : "Đã từ chối yêu cầu trả hàng.");
      setReviewTarget(null);
      setStaffNote("");
      await loadData();
    } catch (err) {
      setModalError((err instanceof Error ? err.message : "") || "Không thể ghi nhận quyết định xử lý khiếu nại.");
    } finally {
      setWorkingId(null);
    }
  };

  const lookupPagination = paginate(orders.filter(order => !lookupSearch.trim() || [order.id, order.orderCode, order.recipientName].some(value => value?.toLowerCase().includes(lookupSearch.trim().toLowerCase()))), lookupPage, 15);

  return (
    <main className="container section" style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <PageHead
        eyebrow="BỘ PHẬN CSKH & KHIẾU NẠI (SUPPORT)"
        title="Trung tâm Chăm sóc Khách hàng & Xử lý Đổi trả"
        description="Tiếp nhận yêu cầu đổi trả trong thời hạn bảo vệ 7 ngày, xác minh bằng chứng và điều phối nhận lại hàng hoàn."
        action={
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            style={{
              padding: "9px 16px",
              borderRadius: "6px",
              border: "1px solid var(--washi-border)",
              background: "transparent",
              color: "var(--washi-ink)",
              cursor: "pointer",
              fontSize: "0.85rem",
            }}
          >
            {loading ? "Đang tải..." : "Làm mới dữ liệu"}
          </button>
        }
      />

      {/* Interactive Drill-Down Cards */}
      <div className="washi-operational-kpis">
        <button
          type="button"
          onClick={() => setTab("returns")}
          style={{
            textAlign: "left",
            cursor: "pointer",
            padding: "16px",
            background: "var(--washi-card)",
            border: `1px solid ${tab === "returns" ? "var(--washi-gold)" : "var(--washi-border)"}`,
            borderRadius: "8px",
          }}
        >
          <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Yêu cầu đổi trả chờ xét duyệt</p>
          <strong style={{ fontSize: "1.4rem", color: "var(--washi-gold)", fontVariantNumeric: "tabular-nums" }}>
            {requestedReturns.length}
          </strong>
        </button>

        <button
          type="button"
          onClick={() => setTab("returns")}
          style={{
            textAlign: "left",
            cursor: "pointer",
            padding: "16px",
            background: "var(--washi-card)",
            border: "1px solid var(--washi-border)",
            borderRadius: "8px",
          }}
        >
          <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Đã duyệt · Chờ nhận lại hàng</p>
          <strong style={{ fontSize: "1.4rem", color: "var(--washi-info)", fontVariantNumeric: "tabular-nums" }}>
            {approvedWaitingReceipt.length}
          </strong>
        </button>

        <button
          type="button"
          onClick={() => setTab("orders")}
          style={{
            textAlign: "left",
            cursor: "pointer",
            padding: "16px",
            background: "var(--washi-card)",
            border: `1px solid ${tab === "orders" ? "var(--washi-emerald)" : "var(--washi-border)"}`,
            borderRadius: "8px",
          }}
        >
          <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Đơn hàng đang theo dõi</p>
          <strong style={{ fontSize: "1.4rem", color: "var(--washi-emerald)", fontVariantNumeric: "tabular-nums" }}>
            {orders.length} ({resolvedReturns.length} hoàn tất)
          </strong>
        </button>

        <button
          type="button"
          onClick={() => setTab("tasks")}
          style={{
            textAlign: "left",
            cursor: "pointer",
            padding: "16px",
            background: "var(--washi-card)",
            border: `1px solid ${tab === "tasks" ? "var(--washi-vermilion)" : "var(--washi-border)"}`,
            borderRadius: "8px",
          }}
        >
          <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Nhiệm vụ CSKH (Chờ / Đang làm)</p>
          <strong style={{ fontSize: "1.4rem", color: "var(--washi-vermilion)", fontVariantNumeric: "tabular-nums" }}>
            {stats?.unclaimedCount ?? 0} / {stats?.inProgressCount ?? 0}
          </strong>
        </button>
      </div>

      {/* Sub Tabs */}
      <div style={{ display: "flex", gap: "8px", borderBottom: "1px solid var(--washi-border)", paddingBottom: "10px", flexWrap: "wrap" }}>
        {[
          ["returns", `Khiếu nại & Đổi trả (${returnsList.length})`],
          ["orders", `Tra cứu đơn hàng (${orders.length})`],
          ["tasks", `Hàng đợi nhiệm vụ CSKH (${tasks.length})`],
        ].map(([k, l]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k as typeof tab)}
            style={{
              padding: "8px 16px",
              borderRadius: "6px",
              border: `1px solid ${tab === k ? "var(--washi-vermilion)" : "transparent"}`,
              background: tab === k ? "var(--washi-warm)" : "transparent",
              color: tab === k ? "var(--washi-ink)" : "var(--washi-ink-secondary)",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {l}
          </button>
        ))}
      </div>

      {loadError && <p role="alert">Không tải được một phần dữ liệu hỗ trợ. <button onClick={() => void loadData()}>Tải lại</button></p>}
      {tab === "returns" && (
        <section className="panel" style={{ padding: "20px", background: "var(--washi-card)", border: "1px solid var(--washi-border)", borderRadius: "8px" }}>
          <TableScroll className="table-wrap" style={{ overflowX: "auto" }} pinActions>
            <table style={{ width: "100%", minWidth: "820px", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--washi-border)", background: "var(--washi-warm)" }}>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)", whiteSpace: "nowrap" }}>Hồ sơ / Đơn hàng</th>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Lý do &amp; Mô tả</th>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)", whiteSpace: "nowrap" }}>Đơn vị nhận hoàn</th>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)", whiteSpace: "nowrap" }}>Trạng thái</th>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)", textAlign: "right", whiteSpace: "nowrap" }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {returnsList.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: "32px", textAlign: "center", color: "var(--washi-ink-muted)" }}>
                      Chưa có yêu cầu trả hàng / khiếu nại nào.
                    </td>
                  </tr>
                ) : (
                  returnsList.map((r) => {
                    const task = tasks.find(t => t.resourceId === r.id && t.taskType === "RETURN_REVIEW" && canClaimTask(t));
                    return <tr key={r.id} style={{ borderBottom: "1px solid var(--washi-warm)" }}>
                      <td style={{ padding: "12px 14px" }}>
                        <strong style={{ color: "var(--washi-ink)" }}>
                          Yêu cầu #{/^demo-return-/i.test(r.id) ? r.id.replace(/^demo-return-/i, "RET-") : r.id}
                        </strong>
                        <div style={{ fontSize: "0.78rem", color: "var(--washi-ink-secondary)" }}>
                          Đơn {resolveOrderCode(orderById.get(r.orderId) ?? r.orderId)}
                        </div>
                      </td>
                      <td style={{ padding: "12px 14px", fontSize: "0.85rem" }}>
                        <div style={{ color: "var(--washi-gold)", fontWeight: 600 }}>{labels[r.reason] || r.reason}</div>
                        <div style={{ color: "var(--washi-ink)", maxWidth: "360px" }}>{r.description}</div>
                        {r.staffNotes && <small style={{ color: "var(--washi-ink-secondary)" }}>CSKH ghi chú: {r.staffNotes}</small>}
                      </td>
                      <td style={{ padding: "12px 14px", fontSize: "0.84rem", color: "var(--washi-ink)", whiteSpace: "nowrap" }}>
                        {r.recipientType === "OPERATIONS" ? "Kho vận hành sàn" : "Người bán trực tiếp"}
                      </td>
                      <td style={{ padding: "12px 14px" }}>
                        <StatusBadge visual={mapReturnLifecycleStatus(r.status, r.recipientType)} />
                      </td>
                      <td style={{ padding: "12px 14px", textAlign: "right" }}>
                        {r.status === "REQUESTED" && hasPermission && task ? (
                          <button type="button" className="button" style={{ whiteSpace: "nowrap" }} onClick={() => void changeAssignment(task.id, "claim")}>
                            Nhận việc xử lý
                          </button>
                        ) : r.status === "REQUESTED" && canReview(r.id) ? (
                          <button
                            type="button"
                            disabled={!hasPermission || workingId === r.id}
                            onClick={() => {
                              setReviewTarget(r);
                              setStaffNote("");
                              setModalError("");
                            }}
                            style={{ padding: "6px 14px", borderRadius: "4px", border: "none", background: "var(--washi-vermilion)", color: "#fff", fontWeight: 600, fontSize: "0.82rem", cursor: "pointer" }}
                          >
                            Xét duyệt khiếu nại
                          </button>
                        ) : (
                          <span style={{ fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>
                            {r.status === "REQUESTED" ? "Chờ nhân viên được phân công" : "Đã xét duyệt"}
                          </span>
                        )}
                      </td>
                    </tr>;
                  })
                )}
              </tbody>
            </table>
          </TableScroll>
        </section>
      )}

      {tab === "orders" && (
        <section className="panel" style={{ padding: "20px", background: "var(--washi-card)", border: "1px solid var(--washi-border)", borderRadius: "8px" }}>
          <input type="search" className="washi-input" aria-label="Tìm đơn hàng CSKH" placeholder="Tìm mã đơn hoặc người nhận…" value={lookupSearch}
            onChange={event => { setLookupSearch(event.target.value); setLookupPage(1); }} />
          <TableScroll className="table-wrap" style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--washi-border)", background: "var(--washi-warm)" }}>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Mã đơn</th>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Người nhận</th>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Tổng tiền</th>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Trạng thái</th>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Vận chuyển</th>
                </tr>
              </thead>
              <tbody>
                {lookupPagination.items.map((o) => (
                  <tr key={o.id} style={{ borderBottom: "1px solid var(--washi-warm)" }}>
                    <td style={{ padding: "12px 14px", fontWeight: 600 }}>{o.orderCode}</td>
                    <td style={{ padding: "12px 14px", fontSize: "0.85rem", color: "var(--washi-ink)" }}>
                      {o.recipientName} ({o.recipientPhone})
                    </td>
                    <td style={{ padding: "12px 14px", fontVariantNumeric: "tabular-nums" }}>{money(o.totalAmount)}</td>
                    <td style={{ padding: "12px 14px" }}><Badge value={o.status} /></td>
                    <td style={{ padding: "12px 14px" }}><StatusBadge visual={mapOrderShipping(o)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
          <PageNavigation {...lookupPagination} noun="đơn hàng" onChange={setLookupPage} />
        </section>
      )}

      {tab === "tasks" && (
        <section className="panel" style={{ padding: "20px", background: "var(--washi-card)", border: "1px solid var(--washi-border)", borderRadius: "8px" }}>
          <h3 style={{ margin: "0 0 12px 0", fontSize: "1.05rem", color: "var(--washi-ink)" }}>Nhiệm vụ nhóm CSKH</h3>
          {tasks.length === 0 ? (
            <div style={{ padding: "24px", color: "var(--washi-ink-muted)" }}>Không có nhiệm vụ nào.</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {tasks.map((t) => (
                <div key={t.id} style={{ padding: "12px", borderRadius: "6px", background: "var(--washi-warm)", border: "1px solid var(--washi-border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div><strong style={{ color: "var(--washi-ink)" }}>{mapTaskTypeLabel(t.taskType)}</strong> · #{t.resourceId.slice(0, 8)}</div>
                  <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                    <Badge value={t.status} />
                    {hasPermission && canClaimTask(t) && (
                      <button type="button" onClick={() => void changeAssignment(t.id, "claim")} style={{ padding: "5px 12px", borderRadius: "4px", border: "none", background: "var(--washi-vermilion)", color: "#fff", fontSize: "0.8rem", cursor: "pointer" }}>Nhận việc</button>
                    )}
                    {t.status === "IN_PROGRESS" && t.assignedTo === u?.id && (
                      <button type="button" onClick={() => void changeAssignment(t.id, "release")} style={{ padding: "5px 10px", borderRadius: "4px", border: "1px solid var(--washi-border)", background: "transparent", color: "var(--washi-ink)", fontSize: "0.8rem", cursor: "pointer" }}>Trả hàng đợi</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Review Return Modal */}
      {reviewTarget && (
        <Modal title={`Xử lý khiếu nại · Đơn ${resolveOrderCode(orderById.get(reviewTarget.orderId) ?? reviewTarget.orderId)}`} onClose={() => setReviewTarget(null)}>
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{ padding: "12px", borderRadius: "6px", background: "var(--washi-warm)", fontSize: "0.86rem", color: "var(--washi-ink)" }}>
              <div><strong>Lý do:</strong> {labels[reviewTarget.reason] ?? reviewTarget.reason}</div>
              <div style={{ marginTop: "4px" }}><strong>Chi tiết:</strong> {reviewTarget.description}</div>
              {reviewTarget.evidenceUrls && (
                <div style={{ marginTop: "6px" }}>
                  Bằng chứng: <a href={reviewTarget.evidenceUrls} target="_blank" rel="noreferrer" style={{ color: "var(--washi-info)" }}>{reviewTarget.evidenceUrls}</a>
                </div>
              )}
            </div>
            <label style={{ fontSize: "0.85rem", color: "var(--washi-ink)" }}>
              Kết luận &amp; Ghi chú CSKH *
              <textarea
                rows={3}
                value={staffNote}
                onChange={(e) => setStaffNote(e.target.value)}
                placeholder="Ghi rõ cơ sở chấp thuận hoàn hàng hoặc lý do từ chối..."
                style={{ width: "100%", marginTop: "4px", padding: "9px 12px", background: "var(--washi-warm)", border: "1px solid var(--washi-border)", borderRadius: "6px", color: "var(--washi-ink)" }}
              />
            </label>
            {modalError && <div style={{ color: "var(--washi-vermilion)", fontSize: "0.85rem" }}>{modalError}</div>}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
              <button type="button" disabled={workingId === reviewTarget.id} onClick={() => handleReviewReturn(false)} style={{ padding: "8px 14px", borderRadius: "6px", border: "1px solid var(--washi-vermilion)", background: "transparent", color: "var(--washi-vermilion)", cursor: "pointer" }}>
                Từ chối hoàn hàng
              </button>
              <button type="button" disabled={workingId === reviewTarget.id} onClick={() => handleReviewReturn(true)} style={{ padding: "8px 16px", borderRadius: "6px", border: "none", background: "var(--washi-emerald)", color: "#fff", fontWeight: 600, cursor: "pointer" }}>
                Chấp thuận hoàn hàng
              </button>
            </div>
          </div>
        </Modal>
      )}
    </main>
  );
}

export default SupportStaffCenter;
