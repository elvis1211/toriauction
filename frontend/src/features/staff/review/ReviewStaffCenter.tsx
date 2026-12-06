import { paginate } from "../../../shared/presentation/pagination";
import { PageNavigation } from "../../../shared/ui/PageNavigation";
import { TableScroll } from "../../../shared/ui/TableScroll";
import { useState, useEffect, useCallback } from "react";
import { useLab, useUser } from "../../../lab/store";
import {
  sprintBApi,
  type StaffTaskDTO,
  type StaffGroupStatsDTO,
  type ProductResponseDTO,
} from "../../../services/api/sprintBApi";
import { kycApi, type IdentityProfileDTO } from "../../../services/api/kycApi";
import { MOCK_MODE } from "../../../lab/services/labService";
import type { Product, Command } from "../../../lab/domain";
import { Badge, money, PageHead, Modal, text } from "../../../lab/ui";
import { IdentityReviewPanel as IdentityReview } from "./IdentityReviewPanel";
import { mapConditionLabel } from "../../../shared/presentation/statusMapper";

const productTaskTypes = new Set(["PRODUCT_FIXED_REVIEW", "PRODUCT_CONSIGNMENT_REVIEW", "PRODUCT_REVISION_REVIEW"]);

export function ReviewStaffCenter() {
  const { state, run, busy, notify } = useLab();
  const u = useUser();

  const [tab, setTab] = useState<"products" | "kyc">("products");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [reviewPage, setReviewPage] = useState(1);
  const [reviewSearch, setReviewSearch] = useState("");
  const REVIEW_PAGE_SIZE = 15;

  // Real Backend State
  const [tasks, setTasks] = useState<StaffTaskDTO[]>([]);
  const [stats, setStats] = useState<StaffGroupStatsDTO | null>(null);
  const [productsById, setProductsById] = useState<Record<string, ProductResponseDTO>>({});
  const [kycProfiles, setKycProfiles] = useState<IdentityProfileDTO[]>([]);
  const [kycStatusFilter, setKycStatusFilter] = useState<string>("PENDING");
  const [loading, setLoading] = useState<boolean>(!MOCK_MODE);
  const [workingId, setWorkingId] = useState<string | null>(null);

  // Selected review modal state
  const [selectedTask, setSelectedTask] = useState<StaffTaskDTO | null>(null);
  const [selectedProductDto, setSelectedProductDto] = useState<ProductResponseDTO | null>(null);
  const [simSelected, setSimSelected] = useState<Product | null>(null);
  const [reason, setReason] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [kycRejectNote, setKycRejectNote] = useState<Record<string, string>>({});

  const hasPermission =
    u?.role === "ADMIN" || (u?.groups && u.groups.includes("REVIEW"));

  const loadReviewData = useCallback(async () => {
    if (MOCK_MODE) return;
    setLoading(true);
    try {
      const [taskRes, statRes, kycRes] = await Promise.allSettled([
        sprintBApi.getStaffGroupTasks("REVIEW"),
        sprintBApi.getStaffGroupStats("REVIEW"),
        kycApi.getStaffKycProfiles(kycStatusFilter === "ALL" ? undefined : kycStatusFilter),
      ]);

      if (taskRes.status === "fulfilled") {
        setTasks(taskRes.value);
        const idsToFetch = Array.from(
          new Set(
            taskRes.value
              .filter((t) => productTaskTypes.has(t.taskType))
              .map((t) => t.id)
              .filter(Boolean)
          )
        );
        if (idsToFetch.length > 0) {
          const prods = await Promise.allSettled(idsToFetch.map((id) => sprintBApi.getReviewSubject(id)));
          const nextMap: Record<string, ProductResponseDTO> = {};
          prods.forEach((r, idx) => {
            if (r.status === "fulfilled") nextMap[idsToFetch[idx]] = r.value;
          });
          setProductsById((prev) => ({ ...prev, ...nextMap }));
        }
      }
      if (statRes.status === "fulfilled") setStats(statRes.value);
      if (kycRes.status === "fulfilled") {
        setKycProfiles(Array.isArray(kycRes.value.data) ? kycRes.value.data : []);
      }
    } finally {
      setLoading(false);
    }
  }, [kycStatusFilter]);

  useEffect(() => {
    loadReviewData();
  }, [loadReviewData]);

  const handleClaimReal = async (task: StaffTaskDTO) => {
    if (!hasPermission) {
      notify("Thao tác yêu cầu quyền nhóm Kiểm duyệt (REVIEW).");
      return;
    }
    setWorkingId(task.id);
    try {
      await sprintBApi.claimTask(task.id);
      const prod = productsById[task.id] || (await sprintBApi.getReviewSubject(task.id));
      setProductsById((prev) => ({ ...prev, [task.id]: prod }));
      setSelectedTask({ ...task, status: "IN_PROGRESS", assignedTo: u?.id });
      setSelectedProductDto(prod);
      setReason("");
      setReviewError("");
      notify("Đã tiếp nhận nhiệm vụ kiểm duyệt (giữ quyền xử lý 2 giờ).");
      await loadReviewData();
    } catch (err) {
      notify((err instanceof Error ? err.message : "") || "Không thể nhận nhiệm vụ từ hàng đợi.");
    } finally {
      setWorkingId(null);
    }
  };

  const handleReleaseReal = async (taskId: string) => {
    setWorkingId(taskId);
    try {
      await sprintBApi.releaseTask(taskId, "Chuyên viên trả lại hàng đợi");
      notify("Đã trả nhiệm vụ về hàng đợi chung.");
      setSelectedTask(null);
      setSelectedProductDto(null);
      await loadReviewData();
    } catch (err) {
      notify((err instanceof Error ? err.message : "") || "Không thể trả lại nhiệm vụ.");
    } finally {
      setWorkingId(null);
    }
  };

  const handleReviewDecisionReal = async (action: "APPROVE" | "REJECT") => {
    if (!selectedTask) return;
    if (action === "REJECT" && reason.trim().length < 5) {
      setReviewError("Vui lòng nhập lý do từ chối chi tiết (tối thiểu 5 ký tự) để người bán chỉnh sửa.");
      return;
    }
    setWorkingId(selectedTask.id);
    setReviewError("");
    try {
      if (selectedTask.taskType === "PRODUCT_REVISION_REVIEW") {
        await sprintBApi.reviewRevision(selectedTask.id, action, reason.trim() || undefined);
      } else {
        await sprintBApi.reviewProduct(selectedTask.id, action, reason.trim() || undefined);
      }
      notify(action === "APPROVE" ? "Đã phê duyệt sản phẩm thành công!" : "Đã từ chối sản phẩm và gửi phản hồi.");
      setSelectedTask(null);
      setSelectedProductDto(null);
      setReason("");
      await loadReviewData();
    } catch (err) {
      setReviewError((err instanceof Error ? err.message : "") || "Không thể ghi nhận quyết định kiểm duyệt.");
    } finally {
      setWorkingId(null);
    }
  };

  const handleKycDecision = async (profile: IdentityProfileDTO, approve: boolean) => {
    const rejectNote = (kycRejectNote[profile.userId] || "").trim();
    if (!approve && rejectNote.length < 5) {
      notify("Vui lòng nhập lý do từ chối hồ sơ KYC tối thiểu 5 ký tự.");
      return;
    }
    setWorkingId(profile.id);
    try {
      await kycApi.reviewIdentity({
        userId: profile.userId,
        approve,
        reason: approve ? "Hồ sơ định danh hợp lệ" : rejectNote,
      });
      notify(approve ? `Đã xác thực KYC cho ${profile.fullName}.` : `Đã từ chối hồ sơ KYC của ${profile.fullName}.`);
      await loadReviewData();
    } catch (err) {
      notify((err instanceof Error ? err.message : "") || "Không thể xử lý hồ sơ KYC.");
    } finally {
      setWorkingId(null);
    }
  };

  if (MOCK_MODE) {
    const act = (c: Command) => void run(c).catch(() => {});
    const pendingProducts = state.products.filter((p) => p.moderation === "PENDING");
    return (
      <main className="container section" style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
        <PageHead
          eyebrow="TRUNG TÂM KIỂM DUYỆT"
          title="Trung tâm Kiểm duyệt & KYC (Chế độ mô phỏng)"
          description="Thẩm định sản phẩm mới và hồ sơ định danh."
        />
        <div style={{ display: "flex", gap: "8px" }}>
          <button type="button" className="button" onClick={() => setSimSelected(pendingProducts[0] || null)}>
            Mở sản phẩm chờ ({pendingProducts.length})
          </button>
        </div>
        {u && <IdentityReview user={u} />}
        {simSelected && (
          <Modal title={`Thẩm định · ${simSelected.name}`} onClose={() => setSimSelected(null)}>
            <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  act({ type: "moderate", product: simSelected.id, approve: true, reason: "Đạt chuẩn kiểm duyệt" });
                  setSimSelected(null);
                }}
              >
                Phê duyệt
              </button>
            </div>
          </Modal>
        )}
      </main>
    );
  }

  const productTasks = tasks
    .filter((t) => {
      if (!productTaskTypes.has(t.taskType)) return false;
      const product = productsById[t.id];
      if (reviewSearch.trim() && ![t.id, t.resourceId, product?.name, product?.brand, product?.categoryId].some(value => value?.toLowerCase().includes(reviewSearch.trim().toLowerCase()))) return false;
      if (statusFilter === "PENDING") return t.status === "PENDING" || t.status === "RELEASED" || t.status === "EXPIRED";
      if (statusFilter === "IN_PROGRESS") return t.status === "IN_PROGRESS";
      if (statusFilter === "COMPLETED") return t.status === "COMPLETED" || t.status === "RESOLVED";
      return true;
    })
    .sort((a, b) => {
      const rank = (s: string) =>
        s === "PENDING" || s === "RELEASED" || s === "EXPIRED"
          ? 0
          : s === "IN_PROGRESS"
            ? 1
            : 2;
      const priority = (task: StaffTaskDTO) => task.status === "IN_PROGRESS" && task.assignedTo === u?.id ? -1 : rank(task.status);
      return priority(a) - priority(b) || a.id.localeCompare(b.id);
    });

  const reviewPagination = paginate(productTasks, reviewPage, REVIEW_PAGE_SIZE);

  return (
    <main className="container section" style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <PageHead
        eyebrow="BỘ PHẬN KIỂM DUYỆT (REVIEW)"
        title="Trung tâm Kiểm duyệt Sản phẩm & Định danh KYC"
        description="Nhận việc theo hàng đợi có thời hạn giữ chỗ 2 giờ, kiểm tra xuất xứ - hình ảnh sản phẩm và xét duyệt hồ sơ định danh người bán."
        action={
          <button
            type="button"
            onClick={loadReviewData}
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
            {loading ? "Đang tải..." : "Làm mới hàng đợi"}
          </button>
        }
      />

      {/* Interactive Drill-Down Metrics Row */}
      <div className="washi-operational-kpis">
        {[
          { key: "PENDING", label: "Chờ nhận duyệt (Hàng đợi)", value: stats?.unclaimedCount ?? 0, color: "var(--washi-gold)" },
          { key: "IN_PROGRESS", label: "Đang có người xử lý", value: stats?.inProgressCount ?? 0, color: "var(--washi-info)" },
          { key: "COMPLETED", label: "Đã hoàn thành kiểm duyệt", value: stats?.completedCount ?? 0, color: "var(--washi-emerald)" },
          { key: "KYC", label: "Hồ sơ KYC theo bộ lọc", value: kycProfiles.length, color: "var(--washi-vermilion)" },
        ].map((card) => (
          <button
            key={card.key}
            type="button"
            onClick={() => {
              if (card.key === "KYC") {
                setTab("kyc");
              } else {
                setTab("products");
                setStatusFilter(statusFilter === card.key ? "ALL" : card.key);
                setReviewPage(1);
              }
            }}
            style={{
              textAlign: "left",
              cursor: "pointer",
              padding: "16px",
              background: "var(--washi-card)",
              border: `1px solid ${(tab === "kyc" && card.key === "KYC") || (tab === "products" && statusFilter === card.key) ? card.color : "var(--washi-border)"}`,
              borderRadius: "8px",
            }}
          >
            <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>{card.label}</p>
            <strong style={{ fontSize: "1.4rem", color: card.color, fontVariantNumeric: "tabular-nums" }}>
              {card.value}
            </strong>
          </button>
        ))}
      </div>

      {/* Sub Tabs */}
      <div style={{ display: "flex", gap: "10px", borderBottom: "1px solid var(--washi-border)", paddingBottom: "10px" }}>
        <button
          type="button"
          onClick={() => setTab("products")}
          style={{
            padding: "8px 16px",
            borderRadius: "6px",
            border: `1px solid ${tab === "products" ? "var(--washi-vermilion)" : "transparent"}`,
            background: tab === "products" ? "var(--washi-warm)" : "transparent",
            color: tab === "products" ? "var(--washi-ink)" : "var(--washi-ink-secondary)",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Hàng đợi kiểm duyệt sản phẩm ({tasks.filter(task => productTaskTypes.has(task.taskType)).length})
        </button>
        <button
          type="button"
          onClick={() => setTab("kyc")}
          style={{
            padding: "8px 16px",
            borderRadius: "6px",
            border: `1px solid ${tab === "kyc" ? "var(--washi-vermilion)" : "transparent"}`,
            background: tab === "kyc" ? "var(--washi-warm)" : "transparent",
            color: tab === "kyc" ? "var(--washi-ink)" : "var(--washi-ink-secondary)",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Xét duyệt hồ sơ KYC ({kycProfiles.length})
        </button>
      </div>

      {tab === "products" && (
        <section className="panel" style={{ padding: "20px", background: "var(--washi-card)", border: "1px solid var(--washi-border)", borderRadius: "8px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "10px" }}>
            <h3 style={{ margin: 0, fontSize: "1.05rem", color: "var(--washi-ink)" }}>Hàng đợi nhiệm vụ kiểm duyệt</h3>
            <div style={{ display: "flex", gap: "6px" }}>
              {[
                ["ALL", "Tất cả"],
                ["PENDING", "Chờ nhận"],
                ["IN_PROGRESS", "Đang xử lý"],
                ["COMPLETED", "Đã hoàn tất"],
              ].map(([k, l]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setStatusFilter(k);
                    setReviewPage(1);
                  }}
                  style={{
                    padding: "5px 12px",
                    fontSize: "0.8rem",
                    borderRadius: "6px",
                    border: `1px solid ${statusFilter === k ? "var(--washi-vermilion)" : "var(--washi-border)"}`,
                    background: statusFilter === k ? "var(--washi-vermilion-soft)" : "transparent",
                    color: "var(--washi-ink)",
                    cursor: "pointer",
                  }}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          <input type="search" className="washi-input" aria-label="Tìm nhiệm vụ kiểm duyệt"
            placeholder="Tìm tên sản phẩm hoặc mã nhiệm vụ…" value={reviewSearch}
            onChange={event => { setReviewSearch(event.target.value); setReviewPage(1); }} />
          <TableScroll className="table-wrap" style={{ overflowX: "auto" }} pinActions>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--washi-border)", background: "var(--washi-warm)" }}>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Sản phẩm / Loại nhiệm vụ</th>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Giá niêm yết</th>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Trạng thái nhiệm vụ</th>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Kết quả / Ghi chú</th>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)", textAlign: "right" }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {productTasks.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: "32px", textAlign: "center", color: "var(--washi-ink-muted)" }}>
                      Không có nhiệm vụ nào trong mục này.
                    </td>
                  </tr>
                ) : (
                  reviewPagination.items.map((t) => {
                    const prod = productsById[t.id];
                    const isMine = t.assignedTo && t.assignedTo === u?.id;
                    const canClaim = t.status === "PENDING" || t.status === "RELEASED" || t.status === "EXPIRED";
                    const canWork = t.status === "IN_PROGRESS" && (isMine || u?.role === "ADMIN");
                    const isDone = t.status === "COMPLETED" || t.status === "RESOLVED";
                    const isBusy = workingId === t.id;

                    return (
                      <tr key={t.id} style={{ borderBottom: "1px solid var(--washi-warm)" }}>
                        <td style={{ padding: "12px 14px" }}>
                          <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                            {prod?.images?.[0] && (
                              <img src={prod.images[0]} alt="" style={{ width: "42px", height: "42px", borderRadius: "6px", objectFit: "cover" }} />
                            )}
                            <div>
                              <strong style={{ color: "var(--washi-ink)", display: "block", fontSize: "0.9rem" }}>
                                {prod?.name || `Hồ sơ sản phẩm #${t.resourceId.slice(0, 8)}`}
                              </strong>
                              <small style={{ color: "var(--washi-ink-secondary)", fontSize: "0.78rem" }}>
                                {t.taskType === "PRODUCT_REVISION_REVIEW" ? "Duyệt chỉnh sửa sản phẩm" : "Kiểm duyệt đăng mới"}
                                {prod?.kind ? ` · ${prod.kind === "CONSIGNMENT" ? "Ký gửi đấu giá" : "Bán trực tiếp"}` : ""}
                              </small>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: "12px 14px", fontVariantNumeric: "tabular-nums", fontWeight: 600 }}>
                          {prod ? money(prod.price) : "Đang tải..."}
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          <Badge value={t.status} />
                          {t.leaseExpiresAt && t.status === "IN_PROGRESS" && (
                            <div style={{ fontSize: "0.75rem", color: "var(--washi-ink-secondary)", marginTop: "4px" }}>
                              Giữ chỗ đến {new Date(t.leaseExpiresAt).toLocaleTimeString("vi-VN")}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: "12px 14px", fontSize: "0.82rem", color: "var(--washi-ink-secondary)" }}>
                          {t.resolutionAction ? `${text(t.resolutionAction)}${t.resolutionNote ? `: ${t.resolutionNote}` : ""}` : "Chưa xử lý"}
                        </td>
                        <td style={{ padding: "12px 14px", textAlign: "right" }}>
                          <div style={{ display: "flex", gap: "6px", justifyContent: "flex-end" }}>
                            {canClaim && (
                              <button
                                type="button"
                                disabled={!hasPermission || isBusy}
                                onClick={() => handleClaimReal(t)}
                                style={{
                                  padding: "6px 12px",
                                  fontSize: "0.8rem",
                                  background: "var(--washi-vermilion)",
                                  border: "none",
                                  borderRadius: "4px",
                                  color: "#fff",
                                  fontWeight: 600,
                                  cursor: "pointer",
                                }}
                              >
                                Nhận duyệt
                              </button>
                            )}
                            {canWork && (
                              <>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={async () => {
                                    const p = prod || (await sprintBApi.getReviewSubject(t.id));
                                    setSelectedTask(t);
                                    setSelectedProductDto(p);
                                    setReason("");
                                    setReviewError("");
                                  }}
                                  style={{
                                    padding: "6px 12px",
                                    fontSize: "0.8rem",
                                    background: "var(--washi-emerald)",
                                    border: "none",
                                    borderRadius: "4px",
                                    color: "#fff",
                                    fontWeight: 600,
                                    cursor: "pointer",
                                  }}
                                >
                                  Thẩm định ngay
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleReleaseReal(t.id)}
                                  style={{
                                    padding: "6px 10px",
                                    fontSize: "0.8rem",
                                    background: "transparent",
                                    border: "1px solid var(--washi-border)",
                                    borderRadius: "4px",
                                    color: "var(--washi-ink)",
                                    cursor: "pointer",
                                  }}
                                >
                                  Trả hàng đợi
                                </button>
                              </>
                            )}
                            {isDone && (
                              <span style={{ fontSize: "0.8rem", color: "var(--washi-emerald)" }}>Đã xử lý</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </TableScroll>
          <PageNavigation {...reviewPagination} noun="nhiệm vụ kiểm duyệt" onChange={setReviewPage} />
        </section>
      )}

      {tab === "kyc" && (
        <section className="panel" style={{ padding: "20px", background: "var(--washi-card)", border: "1px solid var(--washi-border)", borderRadius: "8px", display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
            <h3 style={{ margin: 0, fontSize: "1.05rem", color: "var(--washi-ink)" }}>Danh sách hồ sơ xác thực danh tính (KYC)</h3>
            <select
              value={kycStatusFilter}
              onChange={(e) => setKycStatusFilter(e.target.value)}
              style={{ padding: "7px 12px", background: "var(--washi-card)", border: "1px solid var(--washi-border)", borderRadius: "6px", color: "var(--washi-ink)", fontSize: "0.85rem", width: "auto", minWidth: "200px" }}
            >
              <option value="PENDING">Đang chờ duyệt</option>
              <option value="VERIFIED">Đã xác thực</option>
              <option value="REJECTED">Đã từ chối</option>
              <option value="ALL">Tất cả hồ sơ</option>
            </select>
          </div>

          {kycProfiles.length === 0 ? (
            <div style={{ padding: "32px", textAlign: "center", color: "var(--washi-ink-muted)" }}>
              Không có hồ sơ KYC nào trong trạng thái này.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {kycProfiles.map((k) => {
                const isBusy = workingId === k.id;
                const task = tasks.find(t => t.resourceId === k.id && t.taskType === "SELLER_KYC_REVIEW" && t.status !== "COMPLETED");
                const canClaim = task && ["PENDING", "RELEASED", "EXPIRED"].includes(task.status);
                const canDecide = task?.assignedTo === u?.id && ["IN_PROGRESS", "REASSIGNED"].includes(task?.status ?? "")
                  && Date.parse(task?.leaseExpiresAt ?? "") > Date.now();
                return (
                  <div
                    key={k.id} data-kyc-profile={k.id}
                    style={{
                      padding: "16px",
                      borderRadius: "8px",
                      background: "var(--washi-warm)",
                      border: "1px solid var(--washi-border)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                      <div>
                        <strong style={{ color: "var(--washi-ink)", fontSize: "0.98rem" }}>{k.fullName}</strong>
                        <span style={{ marginLeft: "10px", fontSize: "0.83rem", color: "var(--washi-ink-secondary)" }}>
                          {k.userEmail || ""} {k.userPhone ? `· ${k.userPhone}` : ""}
                        </span>
                      </div>
                      <Badge value={k.status} />
                    </div>
                    <div style={{ fontSize: "0.85rem", color: "var(--washi-ink)", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "8px" }}>
                      <div>Giấy tờ: <strong>{k.documentType} · {k.documentNumber}</strong></div>
                      <div>Địa chỉ: {k.address}</div>
                      {k.bankAccountNumber && (
                        <div>Ngân hàng: {k.bankName} · {k.bankAccountNumber} ({k.bankAccountHolder})</div>
                      )}
                      <div>
                        Ảnh minh chứng:{" "}
                        <a href={k.evidenceUrl} target="_blank" rel="noreferrer" style={{ color: "var(--washi-info)" }}>
                          Xem tài liệu đính kèm
                        </a>
                      </div>
                    </div>

                    {k.status === "PENDING" && canClaim && <button className="button" disabled={!hasPermission || isBusy}
                      onClick={async () => {
                        setWorkingId(k.id);
                        try { await sprintBApi.claimTask(task.id); await loadReviewData(); }
                        catch (error) { notify(error instanceof Error ? error.message : "Không thể nhận hồ sơ."); }
                        finally { setWorkingId(null); }
                      }}>Nhận hồ sơ KYC</button>}
                    {k.status === "PENDING" && !canClaim && !canDecide && <p>Chờ nhiệm vụ xét duyệt hoặc nhân viên đang phụ trách.</p>}
                    {k.status === "PENDING" && canDecide && (
                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center", marginTop: "4px" }}>
                        <button
                          type="button"
                          disabled={!hasPermission || isBusy}
                          onClick={() => handleKycDecision(k, true)}
                          style={{
                            padding: "8px 16px",
                            background: "var(--washi-emerald)",
                            border: "none",
                            borderRadius: "6px",
                            color: "#fff",
                            fontWeight: 600,
                            fontSize: "0.85rem",
                            cursor: "pointer",
                          }}
                        >
                          Phê duyệt KYC
                        </button>
                        <input
                          type="text"
                          aria-label="Lý do từ chối hồ sơ KYC"
                          placeholder="Lý do từ chối nếu hồ sơ không đạt (>= 5 ký tự)..."
                          value={kycRejectNote[k.userId] || ""}
                          onChange={(e) => setKycRejectNote((prev) => ({ ...prev, [k.userId]: e.target.value }))}
                          style={{
                            flex: 1,
                            minWidth: "220px",
                            padding: "8px 12px",
                            background: "var(--washi-warm)",
                            border: "1px solid var(--washi-border)",
                            borderRadius: "6px",
                            color: "var(--washi-ink)",
                            fontSize: "0.85rem",
                          }}
                        />
                        <button
                          type="button"
                          disabled={!hasPermission || isBusy}
                          onClick={() => handleKycDecision(k, false)}
                          style={{
                            padding: "8px 14px",
                            background: "transparent",
                            border: "1px solid rgba(225,29,72,0.5)",
                            borderRadius: "6px",
                            color: "var(--washi-vermilion)",
                            fontSize: "0.85rem",
                            cursor: "pointer",
                          }}
                        >
                          Từ chối
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Inspection Modal */}
      {selectedTask && selectedProductDto && (
        <Modal
          title={`Kiểm duyệt hiện vật · ${selectedProductDto.name}`}
          onClose={() => {
            setSelectedTask(null);
            setSelectedProductDto(null);
            setReviewError("");
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              {(selectedProductDto.images?.length ? selectedProductDto.images : [selectedProductDto.imageUrl]).filter(Boolean).map((img, i) => (
                <img
                  key={i}
                  src={img}
                  alt=""
                  style={{ width: "84px", height: "84px", borderRadius: "8px", objectFit: "cover", border: "1px solid var(--washi-border)" }}
                />
              ))}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", fontSize: "0.88rem", color: "var(--washi-ink)" }}>
              <div>Người bán: <strong>{selectedProductDto.sellerShopName || selectedProductDto.sellerName || "Seller"}</strong></div>
              <div>Danh mục: <strong>{selectedProductDto.categoryName || "Khác"}</strong></div>
              <div>Tình trạng: <strong>{mapConditionLabel(selectedProductDto.condition)}</strong></div>
              <div>Thương hiệu: <strong>{selectedProductDto.brand || "Không khai báo"}</strong></div>
              <div>Số serial: <strong>{selectedProductDto.serial || "Không khai báo"}</strong></div>
              <div>Giá niêm yết: <strong style={{ color: "var(--washi-emerald)" }}>{money(selectedProductDto.price)}</strong></div>
            </div>

            <div style={{ padding: "12px", borderRadius: "6px", background: "var(--washi-warm)", fontSize: "0.88rem", color: "var(--washi-ink)" }}>
              {selectedProductDto.description}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <label style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--washi-ink-secondary)" }}>
                Ghi chú kiểm duyệt / Lý do từ chối (bắt buộc nếu từ chối, &gt;= 5 ký tự)
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Nhận xét về ảnh thực tế, số serial hoặc yêu cầu bổ sung thông tin..."
                style={{
                  padding: "10px 12px",
                  background: "var(--washi-warm)",
                  border: "1px solid var(--washi-border)",
                  borderRadius: "6px",
                  color: "var(--washi-ink)",
                  fontSize: "0.9rem",
                }}
              />
            </div>

            {reviewError && (
              <div style={{ padding: "10px 12px", borderRadius: "6px", background: "var(--washi-vermilion-soft)", border: "1px solid var(--washi-vermilion)", color: "var(--washi-vermilion)", fontSize: "0.85rem" }}>
                {reviewError}
              </div>
            )}

            <div style={{ display: "flex", gap: "10px", justifyContent: "space-between", flexWrap: "wrap" }}>
              <button
                type="button"
                disabled={workingId === selectedTask.id}
                onClick={() => handleReleaseReal(selectedTask.id)}
                style={{
                  padding: "9px 14px",
                  background: "transparent",
                  border: "1px solid var(--washi-border)",
                  borderRadius: "6px",
                  color: "var(--washi-ink)",
                  cursor: "pointer",
                }}
              >
                Trả lại hàng đợi
              </button>
              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  type="button"
                  disabled={workingId === selectedTask.id}
                  onClick={() => handleReviewDecisionReal("REJECT")}
                  style={{
                    padding: "9px 16px",
                    background: "var(--washi-vermilion-soft)",
                    border: "1px solid var(--washi-vermilion)",
                    borderRadius: "6px",
                    color: "var(--washi-vermilion)",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Từ chối sản phẩm
                </button>
                <button
                  type="button"
                  disabled={workingId === selectedTask.id}
                  onClick={() => handleReviewDecisionReal("APPROVE")}
                  style={{
                    padding: "9px 18px",
                    background: "var(--washi-emerald)",
                    border: "none",
                    borderRadius: "6px",
                    color: "#fff",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Phê duyệt lên sàn
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </main>
  );
}

export default ReviewStaffCenter;
