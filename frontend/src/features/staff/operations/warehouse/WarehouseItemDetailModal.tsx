import { useEffect, useState } from "react";
import {
  ArrowRightLeft,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  MapPin,
  ShieldAlert,
  Upload,
} from "lucide-react";
import { Modal, money } from "../../../../lab/ui";
import {
  AUDIT_EVENT_LABELS,
  CUSTODY_LABELS,
  EVIDENCE_TYPE_LABELS,
  INSPECTION_LABELS,
  INSPECTION_OUTCOME_LABELS,
  INSPECTION_TYPE_LABELS,
  MOVEMENT_TYPE_LABELS,
  RECONCILIATION_STATUS_LABELS,
  RECONCILIATION_TYPE_LABELS,
  formatConditionGrade,
  warehouseApi,
  type EvidenceType,
  type InspectionOutcome,
  type InspectionType,
  type InventoryItemDetailDTO,
  type ReconciliationDiscrepancyType,
  type StorageLocationDTO,
} from "../../../../services/api/warehouseApi";
import { mapAuctionStatus, mapOrderStatus, mapPaymentStatus } from "../../../../shared/presentation/statusMapper";

interface WarehouseItemDetailModalProps {
  itemId: string;
  canMutate: boolean;
  onClose: () => void;
  onUpdated: () => void;
  notify: (msg: string) => void;
}

export function WarehouseItemDetailModal({
  itemId,
  canMutate,
  onClose,
  onUpdated,
  notify,
}: WarehouseItemDetailModalProps) {
  const [detail, setDetail] = useState<InventoryItemDetailDTO | null>(null);
  const [suggested, setSuggested] = useState<StorageLocationDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<"overview" | "location" | "inspect" | "evidence" | "reconcile" | "history">("overview");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [lightboxImg, setLightboxImg] = useState<{ url: string; title: string; caption?: string | null } | null>(null);

  // Allocate / Move state
  const [targetLocId, setTargetLocId] = useState("");
  const [moveReason, setMoveReason] = useState("");
  const [moveNotes, setMoveNotes] = useState("");
  const [isQuarantineMove, setIsQuarantineMove] = useState(false);

  // Inspection state
  const [inspType, setInspType] = useState<InspectionType>("PERIODIC");
  const [inspGrade, setInspGrade] = useState("GRADE_A");
  const [inspPack, setInspPack] = useState("Nguyên vẹn");
  const [inspAccessories, setInspAccessories] = useState(true);
  const [inspObs, setInspObs] = useState("");
  const [inspDiscrepancy, setInspDiscrepancy] = useState("");
  const [inspOutcome, setInspOutcome] = useState<InspectionOutcome>("PASSED");

  // Evidence state
  const [evType, setEvType] = useState<EvidenceType>("FRONT_VIEW");
  const [evUrl, setEvUrl] = useState("");
  const [evCaption, setEvCaption] = useState("");
  const [evSellerVisible, setEvSellerVisible] = useState(true);

  // Reconciliation state
  const [recCount, setRecCount] = useState(1);
  const [recLocMatch, setRecLocMatch] = useState(true);
  const [recCondChange, setRecCondChange] = useState(false);
  const [recType, setRecType] = useState<ReconciliationDiscrepancyType>("NONE");
  const [recNotes, setRecNotes] = useState("");

  const loadDetail = async () => {
    setLoading(true);
    setError("");
    try {
      const [d, s] = await Promise.all([
        warehouseApi.getItemDetail(itemId),
        warehouseApi.getSuggestedLocations(itemId),
      ]);
      setDetail(d);
      setSuggested(s);
      setRecCount(d.item.physicalQuantity);
      setInspGrade(d.item.conditionGrade || "GRADE_A");
      if (s.length > 0 && !targetLocId) setTargetLocId(s[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải chi tiết vật phẩm kho.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDetail();
  }, [itemId]);

  const handleFileUpload = (file: File | null) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError("Dung lượng ảnh bằng chứng vượt quá 2MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setEvUrl(reader.result);
        setError("");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAllocateOrMove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !targetLocId) return;
    setBusy(true);
    setError("");
    try {
      if (!detail.item.locationId) {
        await warehouseApi.allocateLocation(itemId, { locationId: targetLocId, notes: moveNotes.trim() || undefined });
        notify("Đã xếp vị trí lưu kho thành công.");
      } else {
        if (moveReason.trim().length < 5) {
          setError("Vui lòng nhập lý do điều chuyển tối thiểu 5 ký tự.");
          setBusy(false);
          return;
        }
        await warehouseApi.moveItem(itemId, {
          toLocationId: targetLocId,
          reason: moveReason.trim(),
          movementType: isQuarantineMove ? "QUARANTINE_MOVE" : "INTERNAL_RELOCATION",
          notes: moveNotes.trim() || undefined,
        });
        notify("Đã điều chuyển nội bộ thành công.");
      }
      setMoveReason("");
      setMoveNotes("");
      await loadDetail();
      onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể cập nhật vị trí lưu kho.");
    } finally {
      setBusy(false);
    }
  };

  const handleRecordInspection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspObs.trim()) {
      setError("Vui lòng nhập nhận xét kiểm định.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await warehouseApi.recordInspection(itemId, {
        inspectionType: inspType,
        conditionGrade: inspGrade,
        packagingCondition: inspPack.trim() || undefined,
        accessoriesVerified: inspAccessories,
        observations: inspObs.trim(),
        discrepancySummary: inspDiscrepancy.trim() || undefined,
        outcome: inspOutcome,
      });
      notify("Đã lưu kết quả kiểm định hiện vật.");
      setInspObs("");
      setInspDiscrepancy("");
      await loadDetail();
      onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu kiểm định.");
    } finally {
      setBusy(false);
    }
  };

  const handleAddEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evUrl.trim()) {
      setError("Vui lòng chọn file ảnh hoặc nhập đường dẫn ảnh bằng chứng hợp lệ.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await warehouseApi.addEvidence(itemId, {
        evidenceType: evType,
        fileUrl: evUrl.trim(),
        caption: evCaption.trim() || undefined,
        sellerVisible: evSellerVisible,
      });
      notify("Đã tải lên ảnh bằng chứng kho.");
      setEvUrl("");
      setEvCaption("");
      await loadDetail();
      onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu ảnh bằng chứng.");
    } finally {
      setBusy(false);
    }
  };

  const handleToggleEvidenceVisibility = async (evidenceId: string, nextVisible: boolean) => {
    setBusy(true);
    setError("");
    try {
      await warehouseApi.updateEvidenceVisibility(itemId, evidenceId, nextVisible);
      notify(nextVisible ? "Đã bật chia sẻ ảnh bằng chứng cho Người bán." : "Đã chuyển ảnh bằng chứng sang chế độ chỉ nội bộ.");
      await loadDetail();
      onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể cập nhật quyền xem ảnh.");
    } finally {
      setBusy(false);
    }
  };

  const handleReconcile = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await warehouseApi.createReconciliation(itemId, {
        countedQuantity: recCount,
        locationMatched: recLocMatch,
        conditionChanged: recCondChange,
        discrepancyType: recType,
        notes: recNotes.trim() || undefined,
      });
      notify("Đã ghi nhận biên bản kiểm kê tồn kho.");
      setRecNotes("");
      await loadDetail();
      onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể ghi nhận kiểm kê.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={detail ? `Hồ sơ hiện vật kho · ${detail.item.productName}` : "Chi tiết hiện vật kho"} onClose={onClose}>
      {loading && !detail ? (
        <p style={{ color: "var(--washi-ink-muted)" }}>Đang tải dữ liệu hiện vật…</p>
      ) : !detail ? (
        <p role="alert" style={{ color: "var(--washi-vermilion)" }}>{error || "Không tìm thấy hiện vật."}</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {error && (
            <div role="alert" style={{ padding: "10px 12px", borderRadius: 6, background: "#fee2e2", color: "#941d17", fontSize: "0.85rem" }}>
              {error}
            </div>
          )}

          {/* Header Summary Card */}
          <div style={{ display: "flex", gap: 12, alignItems: "flex-start", flexWrap: "wrap", padding: 12, background: "var(--washi-warm)", borderRadius: 8, border: "1px solid var(--washi-border)" }}>
            {detail.item.productImageUrl && (
              <img
                src={detail.item.productImageUrl}
                alt={detail.item.productName}
                style={{ width: 72, height: 72, borderRadius: 8, objectFit: "cover", flexShrink: 0 }}
              />
            )}
            <div style={{ flex: "1 1 240px", minWidth: 0 }}>
              <strong style={{ fontSize: "1rem", display: "block" }}>{detail.item.productName}</strong>
              <div style={{ fontSize: "0.8rem", color: "var(--washi-ink-secondary)", marginTop: 2 }}>
                Danh mục: <strong>{detail.item.categoryName}</strong> · Người bán: <strong>{detail.item.sellerName}</strong>
                {detail.productPrice ? ` · Giá tham chiếu: ${money(detail.productPrice)}` : ""}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                <span className="wms-pill wms-pill-info">Lưu ký: {CUSTODY_LABELS[detail.item.custodyStatus]}</span>
                <span
                  className={`wms-pill ${
                    detail.item.inspectionStatus === "INSPECTED"
                      ? "wms-pill-success"
                      : detail.item.inspectionStatus === "PENDING_INSPECTION"
                      ? "wms-pill-neutral"
                      : "wms-pill-danger"
                  }`}
                >
                  Kiểm định: {INSPECTION_LABELS[detail.item.inspectionStatus]}
                </span>
                {detail.item.locationCode ? (
                  <span className="wms-pill wms-pill-success">
                    <MapPin size={12} aria-hidden="true" /> {detail.item.locationCode}
                  </span>
                ) : (
                  <span className="wms-pill wms-pill-warning">Chưa xếp ô lưu trữ</span>
                )}
                {detail.item.auctionStatus && (
                  <span className="wms-pill wms-pill-warning">Đấu giá: {mapAuctionStatus(detail.item.auctionStatus).label}</span>
                )}
                {detail.item.orderStatus && (
                  <span className="wms-pill wms-pill-neutral">
                    Đơn hàng: {mapOrderStatus(detail.item.orderStatus).label} ({mapPaymentStatus(detail.item.paymentStatus).label})
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Sub-navigation */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {(
              [
                ["overview", "Tổng quan"],
                ["location", detail.item.locationId ? "Điều chuyển vị trí" : "Xếp vị trí kho"],
                ["inspect", `Kiểm định (${detail.inspections.length})`],
                ["evidence", `Ảnh bằng chứng (${detail.evidence.length})`],
                ["reconcile", `Kiểm kê (${detail.reconciliations.length})`],
                ["history", `Lịch sử (${detail.movements.length + detail.auditEvents.length})`],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={`washi-btn washi-btn-sm ${section === k ? "washi-btn-primary" : "washi-btn-outline"}`}
                onClick={() => setSection(k)}
              >
                {label}
              </button>
            ))}
          </div>

          {section === "overview" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10, fontSize: "0.85rem" }}>
              <div style={{ padding: 12, border: "1px solid var(--washi-border)", borderRadius: 8 }}>
                <strong>Thông số lưu ký</strong>
                <ul style={{ margin: "8px 0 0", paddingLeft: 18, lineHeight: 1.7 }}>
                  <li>Mã tồn kho: <code>{detail.item.id.length > 20 ? `${detail.item.id.slice(0, 18)}…` : detail.item.id}</code></li>
                  <li>SL dự kiến / nhận / thực tế: <strong>{detail.item.expectedQuantity} / {detail.item.receivedQuantity} / {detail.item.physicalQuantity}</strong></li>
                  <li>Phân hạng: <strong>{formatConditionGrade(detail.item.conditionGrade)}</strong></li>
                  <li>Serial: <strong>{detail.item.serialNumber || "Không khai báo"}</strong></li>
                  <li>Vận đơn gửi kho: <strong>{detail.item.inboundTrackingNumber || "—"}</strong></li>
                </ul>
              </div>
              <div style={{ padding: 12, border: "1px solid var(--washi-border)", borderRadius: 8 }}>
                <strong>Sẵn sàng đấu giá &amp; Ghi chú</strong>
                <div style={{ marginTop: 8 }}>
                  {detail.item.auctionSchedulingReady ? (
                    <span className="wms-pill wms-pill-success">
                      <CheckCircle2 size={13} aria-hidden="true" /> Đủ điều kiện kho cho Đấu giá
                    </span>
                  ) : (
                    <div style={{ color: "var(--washi-vermilion)", fontSize: "0.82rem" }}>
                      <ShieldAlert size={14} aria-hidden="true" style={{ verticalAlign: "text-bottom", marginRight: 4 }} />
                      {detail.item.readinessBlockers.join(" · ")}
                    </div>
                  )}
                </div>
                {detail.conditionNotes && <p style={{ margin: "8px 0 0" }}><strong>Tình trạng:</strong> {detail.conditionNotes}</p>}
                {detail.accessoriesNotes && <p style={{ margin: "6px 0 0" }}><strong>Phụ kiện:</strong> {detail.accessoriesNotes}</p>}
              </div>
            </div>
          )}

          {section === "location" && (
            <form onSubmit={handleAllocateOrMove} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--washi-ink-secondary)" }}>
                {detail.item.locationCode
                  ? `Vị trí hiện tại: ${detail.item.locationCode}. Chỉ hỗ trợ điều chuyển nội bộ trong cùng kho (chuyển liên kho hiện bị khóa theo chính sách).`
                  : "Chọn ô lưu trữ phù hợp danh mục sản phẩm và còn sức chứa để hoàn tất xếp kho."}
              </p>
              <label className="wms-field">
                <span>Ô lưu trữ đích (gợi ý phù hợp danh mục)</span>
                <select value={targetLocId} onChange={(e) => setTargetLocId(e.target.value)} required>
                  <option value="">-- Chọn ô lưu trữ --</option>
                  {suggested
                    .filter((l) => l.id !== detail.item.locationId)
                    .map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.locationCode} — {loc.zoneName} (Còn trống {loc.remainingCapacity}/{loc.capacity})
                      </option>
                    ))}
                </select>
              </label>
              {detail.item.locationId && (
                <>
                  <label className="wms-field">
                    <span>Lý do điều chuyển (bắt buộc)</span>
                    <input
                      type="text"
                      value={moveReason}
                      onChange={(e) => setMoveReason(e.target.value)}
                      placeholder="VD: Sắp xếp lại kệ tối ưu hoặc đưa sang khu cách ly kiểm định"
                      required
                    />
                  </label>
                  <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.84rem" }}>
                    <input
                      type="checkbox"
                      checked={isQuarantineMove}
                      onChange={(e) => setIsQuarantineMove(e.target.checked)}
                    />
                    <span>Đánh dấu đây là thao tác chuyển sang khu cách ly (QUARANTINE_MOVE)</span>
                  </label>
                </>
              )}
              <label className="wms-field">
                <span>Ghi chú bổ sung</span>
                <input type="text" value={moveNotes} onChange={(e) => setMoveNotes(e.target.value)} placeholder="Tùy chọn" />
              </label>
              {canMutate ? (
                <button type="submit" disabled={busy || !targetLocId} className="washi-btn washi-btn-primary washi-btn-sm">
                  <ArrowRightLeft size={14} aria-hidden="true" />
                  <span>{busy ? "Đang xử lý…" : detail.item.locationId ? "Xác nhận điều chuyển nội bộ" : "Xác nhận xếp vào ô lưu trữ"}</span>
                </button>
              ) : (
                <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--washi-ink-muted)" }}>
                  Chỉ nhân sự nhóm OPERATIONS mới có quyền xếp vị trí hoặc điều chuyển hiện vật.
                </p>
              )}
            </form>
          )}

          {section === "inspect" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {canMutate && (
                <form onSubmit={handleRecordInspection} style={{ display: "flex", flexDirection: "column", gap: 10, padding: 12, border: "1px solid var(--washi-border)", borderRadius: 8 }}>
                  <strong>Ghi nhận kiểm định / tái kiểm định</strong>
                  <div className="wms-form-grid">
                    <label className="wms-field">
                      <span>Loại kiểm định</span>
                      <select value={inspType} onChange={(e) => setInspType(e.target.value as InspectionType)}>
                        <option value="INTAKE">Kiểm định tiếp nhận</option>
                        <option value="PERIODIC">Kiểm định định kỳ</option>
                        <option value="REINSPECTION">Tái kiểm định xử lý sai lệch</option>
                        <option value="PRE_OUTBOUND">Kiểm tra trước xuất kho</option>
                        <option value="RETURN_CHECK">Kiểm định hàng hoàn trả</option>
                      </select>
                    </label>
                    <label className="wms-field">
                      <span>Kết quả kiểm định</span>
                      <select value={inspOutcome} onChange={(e) => setInspOutcome(e.target.value as InspectionOutcome)}>
                        <option value="PASSED">Đạt kiểm định (PASSED)</option>
                        <option value="REINSPECTION_REQUIRED">Yêu cầu tái kiểm định</option>
                        <option value="DISCREPANCY_DETECTED">Phát hiện sai lệch</option>
                        <option value="QUARANTINED">Cách ly hiện vật (QUARANTINED)</option>
                      </select>
                    </label>
                    <label className="wms-field">
                      <span>Phân hạng tình trạng</span>
                      <select value={inspGrade} onChange={(e) => setInspGrade(e.target.value)}>
                        <option value="MINT">MINT — Như mới</option>
                        <option value="GRADE_A">GRADE_A — Rất tốt</option>
                        <option value="GRADE_B">GRADE_B — Khá tốt</option>
                        <option value="GRADE_C">GRADE_C — Có dấu hiệu sử dụng</option>
                        <option value="DAMAGED">DAMAGED — Có hư hại</option>
                      </select>
                    </label>
                    <label className="wms-field">
                      <span>Tình trạng bao bì</span>
                      <input type="text" value={inspPack} onChange={(e) => setInspPack(e.target.value)} />
                    </label>
                  </div>
                  <label className="wms-field">
                    <span>Nhận xét chi tiết hiện trạng</span>
                    <textarea rows={2} value={inspObs} onChange={(e) => setInspObs(e.target.value)} required placeholder="Mô tả chi tiết tình trạng thực tế..." />
                  </label>
                  {(inspOutcome === "DISCREPANCY_DETECTED" || inspOutcome === "QUARANTINED") && (
                    <label className="wms-field">
                      <span>Mô tả sai lệch / lý do cách ly (bắt buộc)</span>
                      <textarea rows={2} value={inspDiscrepancy} onChange={(e) => setInspDiscrepancy(e.target.value)} required />
                    </label>
                  )}
                  <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.84rem" }}>
                    <input type="checkbox" checked={inspAccessories} onChange={(e) => setInspAccessories(e.target.checked)} />
                    <span>Đã đối chiếu đủ phụ kiện đi kèm</span>
                  </label>
                  <button type="submit" disabled={busy} className="washi-btn washi-btn-primary washi-btn-sm">
                    <ClipboardCheck size={14} aria-hidden="true" />
                    <span>{busy ? "Đang lưu…" : "Lưu kết quả kiểm định"}</span>
                  </button>
                </form>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {detail.inspections.map((ins) => (
                  <div key={ins.id} style={{ padding: 10, background: "var(--washi-warm)", borderRadius: 8, border: "1px solid var(--washi-border)", fontSize: "0.83rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 6 }}>
                      <strong>{INSPECTION_TYPE_LABELS[ins.inspectionType] || ins.inspectionType} · {formatConditionGrade(ins.conditionGrade)}</strong>
                      <span className={`wms-pill ${ins.outcome === "PASSED" ? "wms-pill-success" : "wms-pill-danger"}`}>
                        {INSPECTION_OUTCOME_LABELS[ins.outcome] || ins.outcome}
                      </span>
                    </div>
                    <p style={{ margin: "4px 0 0" }}>{ins.observations}</p>
                    {ins.discrepancySummary && (
                      <p style={{ margin: "4px 0 0", color: "var(--washi-vermilion)" }}>Sai lệch: {ins.discrepancySummary}</p>
                    )}
                    <small style={{ color: "var(--washi-ink-muted)" }}>
                      Kiểm định bởi {ins.inspectorName} · {new Date(ins.inspectedAt).toLocaleString("vi-VN")}
                    </small>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === "evidence" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {canMutate && (
                <form onSubmit={handleAddEvidence} style={{ display: "flex", flexDirection: "column", gap: 10, padding: 12, border: "1px solid var(--washi-border)", borderRadius: 8 }}>
                  <strong>
                    <Camera size={14} aria-hidden="true" style={{ verticalAlign: "text-bottom", marginRight: 6 }} />
                    Thêm ảnh bằng chứng kho (JPEG, PNG, WebP · Tối đa 2MB)
                  </strong>
                  <div className="wms-form-grid">
                    <label className="wms-field">
                      <span>Loại ảnh bằng chứng</span>
                      <select value={evType} onChange={(e) => setEvType(e.target.value as EvidenceType)}>
                        {(Object.keys(EVIDENCE_TYPE_LABELS) as EvidenceType[]).map((k) => (
                          <option key={k} value={k}>{EVIDENCE_TYPE_LABELS[k]}</option>
                        ))}
                      </select>
                    </label>
                    <label className="wms-field">
                      <span>Chọn file ảnh từ máy (hoặc nhập URL bên dưới)</span>
                      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => handleFileUpload(e.target.files?.[0] || null)} />
                    </label>
                  </div>
                  <label className="wms-field">
                    <span>Đường dẫn ảnh (/images/... hoặc Data URI)</span>
                    <input type="text" value={evUrl} onChange={(e) => setEvUrl(e.target.value)} placeholder="/images/catalog/... hoặc tải file lên" required />
                  </label>
                  <label className="wms-field">
                    <span>Chú thích ảnh</span>
                    <input type="text" value={evCaption} onChange={(e) => setEvCaption(e.target.value)} placeholder="VD: Góc chụp mặt trước có tem nguyên seal" />
                  </label>
                  <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.84rem" }}>
                    <input type="checkbox" checked={evSellerVisible} onChange={(e) => setEvSellerVisible(e.target.checked)} />
                    <span>Cho phép Người bán xem ảnh bằng chứng này (không lộ vị trí kho)</span>
                  </label>
                  <button type="submit" disabled={busy} className="washi-btn washi-btn-primary washi-btn-sm">
                    <Upload size={14} aria-hidden="true" />
                    <span>{busy ? "Đang tải lên…" : "Lưu ảnh bằng chứng"}</span>
                  </button>
                </form>
              )}

              {detail.evidence.length === 0 ? (
                <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--washi-ink-muted)" }}>Chưa có ảnh bằng chứng kho nào.</p>
              ) : (
                <div className="wms-evidence-grid">
                  {detail.evidence.map((ev) => (
                    <div key={ev.id} className="wms-evidence-card">
                      <button
                        type="button"
                        onClick={() => setLightboxImg({ url: ev.fileUrl, title: EVIDENCE_TYPE_LABELS[ev.evidenceType], caption: ev.caption })}
                        style={{ padding: 0, border: "none", background: "transparent", cursor: "zoom-in", display: "block", width: "100%" }}
                        aria-label={`Phóng to ảnh ${EVIDENCE_TYPE_LABELS[ev.evidenceType]}`}
                      >
                        <img src={ev.fileUrl} alt={ev.caption || EVIDENCE_TYPE_LABELS[ev.evidenceType]} />
                      </button>
                      <div style={{ padding: 8, fontSize: "0.75rem", display: "flex", flexDirection: "column", gap: 4 }}>
                        <strong style={{ display: "block" }}>{EVIDENCE_TYPE_LABELS[ev.evidenceType]}</strong>
                        {ev.caption && <span style={{ color: "var(--washi-ink-secondary)" }}>{ev.caption}</span>}
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 4, marginTop: 2 }}>
                          <span className={`wms-pill ${ev.sellerVisible ? "wms-pill-success" : "wms-pill-neutral"}`} style={{ fontSize: "0.68rem" }}>
                            {ev.sellerVisible ? "Chia sẻ Seller" : "Chỉ nội bộ"}
                          </span>
                          {canMutate && (
                            <button
                              type="button"
                              disabled={busy}
                              className="washi-btn washi-btn-ghost washi-btn-sm"
                              style={{ padding: "2px 6px", fontSize: "0.7rem" }}
                              onClick={() => void handleToggleEvidenceVisibility(ev.id, !ev.sellerVisible)}
                            >
                              {ev.sellerVisible ? "Ẩn Seller" : "Bật chia sẻ"}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {section === "reconcile" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {canMutate && (
                <form onSubmit={handleReconcile} style={{ display: "flex", flexDirection: "column", gap: 10, padding: 12, border: "1px solid var(--washi-border)", borderRadius: 8 }}>
                  <strong>Lập phiếu kiểm kê tồn kho thực tế</strong>
                  <div className="wms-form-grid">
                    <label className="wms-field">
                      <span>Số lượng thực đếm (Hệ thống: {detail.item.physicalQuantity})</span>
                      <input type="number" min={0} max={1000} value={recCount} onChange={(e) => setRecCount(Number(e.target.value))} required />
                    </label>
                    <label className="wms-field">
                      <span>Loại sai lệch</span>
                      <select value={recType} onChange={(e) => setRecType(e.target.value as ReconciliationDiscrepancyType)}>
                        <option value="NONE">Không có sai lệch</option>
                        <option value="QUANTITY_MISMATCH">Sai lệch số lượng</option>
                        <option value="WRONG_LOCATION">Đặt nhầm vị trí ô kho</option>
                        <option value="CONDITION_CHANGE">Thay đổi tình trạng bảo quản</option>
                        <option value="MISSING_ACCESSORIES">Thiếu phụ kiện</option>
                        <option value="INVESTIGATION_REQUIRED">Cần điều tra chuyên sâu</option>
                      </select>
                    </label>
                  </div>
                  <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: "0.84rem" }}>
                    <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <input type="checkbox" checked={recLocMatch} onChange={(e) => setRecLocMatch(e.target.checked)} />
                      <span>Đúng vị trí ô kho</span>
                    </label>
                    <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <input type="checkbox" checked={recCondChange} onChange={(e) => setRecCondChange(e.target.checked)} />
                      <span>Có thay đổi tình trạng vật lý</span>
                    </label>
                  </div>
                  <label className="wms-field">
                    <span>Ghi chú kiểm kê</span>
                    <input type="text" value={recNotes} onChange={(e) => setRecNotes(e.target.value)} placeholder="Ghi nhận kết quả kiểm đếm thực tế" />
                  </label>
                  <button type="submit" disabled={busy} className="washi-btn washi-btn-primary washi-btn-sm">
                    {busy ? "Đang lưu…" : "Xác nhận kết quả kiểm kê"}
                  </button>
                </form>
              )}

              {detail.reconciliations.map((r) => (
                <div key={r.id} style={{ padding: 10, background: "var(--washi-warm)", borderRadius: 8, border: "1px solid var(--washi-border)", fontSize: "0.83rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                    <strong>
                      Lúc kiểm: {r.countedQuantity}/{r.expectedQuantity} · {RECONCILIATION_TYPE_LABELS[r.discrepancyType] || r.discrepancyType}
                    </strong>
                    <span className={`wms-pill ${r.status === "VERIFIED" || r.status === "RESOLVED" ? "wms-pill-success" : "wms-pill-danger"}`}>
                      {RECONCILIATION_STATUS_LABELS[r.status] || r.status}
                    </span>
                  </div>
                  {r.notes && <p style={{ margin: "4px 0 0" }}>{r.notes}</p>}
                  {r.resolutionNotes && <p style={{ margin: "4px 0 0", color: "var(--washi-emerald)" }}>Kết luận xử lý: {r.resolutionNotes}</p>}
                  <small style={{ color: "var(--washi-ink-muted)" }}>
                    Kiểm kê bởi {r.verifiedByName} · {new Date(r.verifiedAt).toLocaleString("vi-VN")}
                  </small>
                </div>
              ))}
            </div>
          )}

          {section === "history" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <strong style={{ fontSize: "0.88rem" }}>Lịch sử di chuyển vị trí ({detail.movements.length})</strong>
              {detail.movements.map((m) => (
                <div key={m.id} style={{ padding: 10, background: "var(--washi-warm)", borderRadius: 8, fontSize: "0.82rem" }}>
                  <strong>{MOVEMENT_TYPE_LABELS[m.movementType] || m.movementType}</strong>:{" "}
                  <code>{m.fromLocationCode || "TIẾP NHẬN"}</code> → <code>{m.toLocationCode || "XUẤT KHO"}</code>
                  <div>{m.reason}</div>
                  <small style={{ color: "var(--washi-ink-muted)" }}>
                    {m.performedByName} · {new Date(m.createdAt).toLocaleString("vi-VN")}
                  </small>
                </div>
              ))}

              <strong style={{ fontSize: "0.88rem", marginTop: 6 }}>Nhật ký kiểm toán hiện vật ({detail.auditEvents.length})</strong>
              {detail.auditEvents.map((a) => (
                <div key={a.id} style={{ padding: 8, borderBottom: "1px solid var(--washi-border-subtle)", fontSize: "0.8rem" }}>
                  <strong>[{AUDIT_EVENT_LABELS[a.eventType] || a.eventType}]</strong> {a.summary}
                  <div style={{ color: "var(--washi-ink-muted)" }}>
                    {a.actorName} ({a.actorRole === "OPERATIONS" ? "Vận hành Kho" : a.actorRole}) · {new Date(a.createdAt).toLocaleString("vi-VN")}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {lightboxImg && (
        <div
          className="wms-lightbox-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={`Xem ảnh phóng to: ${lightboxImg.title}`}
          onClick={() => setLightboxImg(null)}
        >
          <div className="wms-lightbox-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <strong>{lightboxImg.title}</strong>
              <button type="button" className="washi-btn washi-btn-outline washi-btn-sm" onClick={() => setLightboxImg(null)}>
                Đóng phóng to
              </button>
            </div>
            <img src={lightboxImg.url} alt={lightboxImg.caption || lightboxImg.title} />
            {lightboxImg.caption && <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--washi-ink-secondary)" }}>{lightboxImg.caption}</p>}
          </div>
        </div>
      )}
    </Modal>
  );
}
