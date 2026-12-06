import { useMemo, useState } from "react";
import { CalendarClock, Camera, PackageCheck, ShieldCheck, Truck } from "lucide-react";
import type { Product } from "../../../lab/domain";
import { Badge, money } from "../../../lab/ui";
import type { ConsignmentResponseDTO } from "../../../services/api/sprintCApi";
import {
  CUSTODY_LABELS,
  EVIDENCE_TYPE_LABELS,
  INSPECTION_LABELS,
  formatConditionGrade,
  warehouseApi,
  type SellerCustodyViewDTO,
} from "../../../services/api/warehouseApi";
import { paginate } from "../../../shared/presentation/pagination";
import { PageNavigation } from "../../../shared/ui/PageNavigation";
import { WashiBadge, WashiButton, type WashiBadgeTone } from "../../../shared/ui/WashiPrimitives";
import { InventoryThumbnail } from "../../../components/common/InventoryThumbnail";
import "../../staff/operations/warehouse/warehouse-wms.css";

export interface CustodyTimelineStep {
  key: string;
  label: string;
  state: "done" | "current" | "pending" | "alert";
  note?: string;
}

export function buildSellerCustodyTimeline(
  c: ConsignmentResponseDTO,
  custody?: SellerCustodyViewDTO | null,
): CustodyTimelineStep[] {
  const isClosedError = ["REJECTED", "CANCELLED", "WITHDRAWN"].includes(c.status);
  const proposalAccepted = c.latestProposal?.status === "ACCEPTED" || ["PROPOSAL_ACCEPTED", "FEE_PENDING", "FEE_PAID", "SCHEDULED", "ACTIVE", "SETTLED", "UNSOLD"].includes(c.status);
  const proposalRejected = c.latestProposal?.status === "REJECTED";
  const feePaid = c.feePolicyStatus === "PAID" || ["FEE_PAID", "SCHEDULED", "ACTIVE", "SETTLED", "UNSOLD"].includes(c.status);
  const auctionStarted = ["SCHEDULED", "ACTIVE", "SETTLED", "UNSOLD"].includes(c.status);

  if (c.serviceType === "ONLINE") {
    return [
      { key: "submit", label: "1. Gửi hồ sơ", state: "done" },
      {
        key: "appraisal",
        label: "2. Thẩm định giá",
        state: proposalRejected ? "alert" : proposalAccepted ? "done" : "current",
        note: proposalRejected ? "Đề xuất cần định giá lại" : undefined,
      },
      {
        key: "fee",
        label: "3. Phí dịch vụ",
        state: feePaid ? "done" : proposalAccepted ? "current" : "pending",
      },
      {
        key: "auction",
        label: "4. Phiên đấu giá",
        state: isClosedError ? "alert" : c.status === "SETTLED" ? "done" : auctionStarted ? "current" : "pending",
        note: "Người bán tự lưu giữ hiện vật",
      },
    ];
  }

  const hasInbound = Boolean(c.inboundTrackingNumber) || c.physicalCustody || Boolean(custody && custody.custodyStatus !== "AWAITING_INBOUND");
  const custodyStatus = custody?.custodyStatus;
  const inspStatus = custody?.inspectionStatus;
  const hasCustodyAlert =
    c.warehouseReceiptStatus === "ON_HOLD" ||
    Boolean(custody?.discrepancyOpen) ||
    inspStatus === "QUARANTINED" ||
    inspStatus === "DISCREPANCY_DETECTED" ||
    inspStatus === "REINSPECTION_REQUIRED";
  const inVault = c.physicalCustody || custodyStatus === "STORED" || custodyStatus === "OUTBOUND_PREP" || custodyStatus === "RELEASED" || custodyStatus === "RETURNED_TO_SELLER";
  const released = custodyStatus === "RELEASED" || custodyStatus === "RETURNED_TO_SELLER";

  return [
    { key: "submit", label: "1. Gửi hồ sơ", state: "done" },
    {
      key: "appraisal",
      label: "2. Thẩm định & Phí",
      state: proposalRejected ? "alert" : feePaid ? "done" : "current",
      note: proposalRejected ? "Yêu cầu định giá lại" : undefined,
    },
    {
      key: "inbound",
      label: "3. Gửi hàng về kho",
      state: hasInbound ? "done" : feePaid ? "current" : "pending",
    },
    {
      key: "vault",
      label: "4. Kiểm định & Lưu kho",
      state: hasCustodyAlert ? "alert" : inVault ? "done" : hasInbound ? "current" : "pending",
      note: hasCustodyAlert
        ? inspStatus
          ? INSPECTION_LABELS[inspStatus]
          : "Tạm giữ do sai khác"
        : custodyStatus
        ? CUSTODY_LABELS[custodyStatus]
        : undefined,
    },
    {
      key: "auction",
      label: "5. Đấu giá & Bàn giao",
      state: isClosedError ? "alert" : released || c.status === "SETTLED" ? "done" : auctionStarted ? "current" : "pending",
      note: custodyStatus === "RETURNED_TO_SELLER" ? "Đã xuất trả người bán" : undefined,
    },
  ];
}

const CONSIGNMENT_STATUS_MAP: Record<string, { label: string; tone: WashiBadgeTone }> = {
  DRAFT: { label: "Bản nháp", tone: "neutral" },
  SUBMITTED: { label: "Chờ thẩm định", tone: "info" },
  APPRAISAL_IN_PROGRESS: { label: "Đang thẩm định", tone: "info" },
  PROPOSAL_PENDING: { label: "Chờ phản hồi đề xuất", tone: "warning" },
  PROPOSAL_ACCEPTED: { label: "Đã chấp thuận đề xuất", tone: "success" },
  AWAITING_INBOUND_SHIPMENT: { label: "Chờ gửi hiện vật về kho", tone: "warning" },
  FEE_PENDING: { label: "Chờ hoàn tất phí dịch vụ", tone: "warning" },
  FEE_PAID: { label: "Đã nộp phí dịch vụ", tone: "success" },
  IN_CUSTODY: { label: "Đã lưu kho bảo an", tone: "success" },
  READY_TO_SCHEDULE: { label: "Sẵn sàng lập lịch", tone: "success" },
  SCHEDULED: { label: "Đã lập lịch đấu giá", tone: "info" },
  ACTIVE: { label: "Đang đấu giá", tone: "success" },
  UNSOLD: { label: "Không đạt giá sàn", tone: "neutral" },
  SETTLED: { label: "Đã hoàn tất đối soát", tone: "success" },
  REJECTED: { label: "Đã từ chối", tone: "danger" },
  CANCELLED: { label: "Đã hủy", tone: "danger" },
  WITHDRAWN: { label: "Đã rút hồ sơ", tone: "neutral" },
};

const PROPOSAL_STATUS_MAP: Record<string, { label: string; tone: WashiBadgeTone }> = {
  DRAFT: { label: "Bản nháp", tone: "neutral" },
  SUBMITTED: { label: "Chờ phản hồi", tone: "warning" },
  ACCEPTED: { label: "Đã chấp thuận", tone: "success" },
  REJECTED: { label: "Yêu cầu định giá lại", tone: "danger" },
  SUPERSEDED: { label: "Đã thay thế", tone: "neutral" },
};

export interface InboundShipmentDraft {
  carrier: string;
  tracking: string;
  notes: string;
}

export function canDeclarePremiumInbound(
  c: ConsignmentResponseDTO,
  allowPreFeeMock = false,
): boolean {
  if (
    c.serviceType !== "PREMIUM" ||
    c.physicalCustody ||
    Boolean(c.inboundTrackingNumber)
  ) {
    return false;
  }
  if (c.status === "FEE_PAID" && c.feePolicyStatus === "PAID") return true;
  if (c.status === "AWAITING_INBOUND_SHIPMENT") return true;
  if (
    allowPreFeeMock &&
    (c.status === "PROPOSAL_ACCEPTED" || c.status === "FEE_PENDING")
  ) {
    return true;
  }
  return false;
}

export interface ConsignmentListProps {
  consignments: ConsignmentResponseDTO[];
  productById: Map<string, Product>;
  workingReqId: string | null;
  allowPreFeeInbound?: boolean;
  cardErrors?: Record<string, string>;
  rejectDraft: Record<string, string>;
  onRejectDraftChange: (reqId: string, value: string) => void;
  shipmentDraft: Record<string, InboundShipmentDraft>;
  onShipmentDraftChange: (reqId: string, draft: InboundShipmentDraft) => void;
  onAcceptProposal: (reqId: string, proposalId: string) => void;
  onRejectProposal: (reqId: string, proposalId: string) => void;
  onSubmitInbound: (reqId: string) => void;
}

function formatBackendTime(iso?: string): string {
  if (!iso) return "—";
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return iso;
  return new Date(parsed).toLocaleString("vi-VN");
}

function getNextAllowedActionLabel(
  c: ConsignmentResponseDTO,
  allowPreFeeInbound = false,
): string {
  const proposal = c.latestProposal;
  if (proposal && proposal.status === "SUBMITTED") {
    return "Chờ Người bán phản hồi đề xuất định giá";
  }
  if (c.serviceType === "PREMIUM" && !c.physicalCustody) {
    if (c.inboundTrackingNumber) {
      return "Đã khai báo vận đơn gửi kho · Chờ vận hành nghiệm thu nhập kho";
    }
    if (canDeclarePremiumInbound(c, allowPreFeeInbound)) {
      return "Khai báo vận đơn gửi hiện vật về kho bảo an Torii";
    }
    if (c.status === "PROPOSAL_ACCEPTED" || c.status === "FEE_PENDING") {
      return "Đề xuất đã được chấp thuận · Chờ xác nhận phí dịch vụ trước khi gửi kho";
    }
  }
  if (c.status === "SUBMITTED") {
    return "Chờ bộ phận Đấu giá thẩm định và gửi đề xuất";
  }
  if (c.status === "PROPOSAL_ACCEPTED" && c.serviceType === "ONLINE") {
    return "Đề xuất đã được chấp thuận · Chờ bộ phận Đấu giá lên lịch phiên";
  }
  if (c.status === "FEE_PAID" && c.serviceType === "ONLINE") {
    return "Đã xác nhận phí dịch vụ · Chờ bộ phận Đấu giá lên lịch phiên";
  }
  if (c.status === "SCHEDULED" || c.status === "ACTIVE") {
    return "Phiên đấu giá đã được lập lịch / đang diễn ra";
  }
  return "Theo dõi cập nhật trạng thái từ hệ thống";
}

export function ConsignmentList({
  consignments,
  productById,
  workingReqId,
  allowPreFeeInbound = false,
  cardErrors = {},
  rejectDraft,
  onRejectDraftChange,
  shipmentDraft,
  onShipmentDraftChange,
  onAcceptProposal,
  onRejectProposal,
  onSubmitInbound,
}: ConsignmentListProps) {
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [page, setPage] = useState<number>(1);
  const PAGE_SIZE = 6;
  const [custodyById, setCustodyById] = useState<Record<string, SellerCustodyViewDTO>>({});
  const [custodyLoadingId, setCustodyLoadingId] = useState<string | null>(null);
  const [custodyErrorById, setCustodyErrorById] = useState<Record<string, string>>({});
  const [lightboxImg, setLightboxImg] = useState<{ url: string; title: string; caption?: string | null } | null>(null);

  const toggleSellerCustody = async (consignmentId: string) => {
    if (custodyById[consignmentId]) {
      setCustodyById((prev) => {
        const next = { ...prev };
        delete next[consignmentId];
        return next;
      });
      return;
    }
    setCustodyLoadingId(consignmentId);
    setCustodyErrorById((prev) => ({ ...prev, [consignmentId]: "" }));
    try {
      const data = await warehouseApi.getSellerCustody(consignmentId);
      setCustodyById((prev) => ({ ...prev, [consignmentId]: data }));
    } catch (err) {
      setCustodyErrorById((prev) => ({
        ...prev,
        [consignmentId]: err instanceof Error ? err.message : "Không thể tải trạng thái lưu ký kho.",
      }));
    } finally {
      setCustodyLoadingId(null);
    }
  };

  const filtered = useMemo(() => {
    if (statusFilter === "ALL") return consignments;
    if (statusFilter === "PROPOSAL_PENDING") {
      return consignments.filter(
        (c) =>
          c.status === "PROPOSAL_PENDING" ||
          c.latestProposal?.status === "SUBMITTED",
      );
    }
    if (statusFilter === "OTHER") {
      return consignments.filter(
        (c) =>
          c.status !== "SUBMITTED" &&
          c.status !== "PROPOSAL_PENDING" &&
          c.status !== "PROPOSAL_ACCEPTED",
      );
    }
    return consignments.filter((c) => c.status === statusFilter);
  }, [consignments, statusFilter]);
  const pagination = paginate(filtered, page, PAGE_SIZE);

  return (
    <section
      className="washi-consign-ledger"
      aria-labelledby="seller-consignments-heading"
    >
      <div className="washi-consign-header-row">
        <div style={{ minWidth: 0, maxWidth: "100%" }}>
          <span className="washi-micro-label">HỒ SƠ KÝ GỬI ĐẤU GIÁ</span>
          <h2
            id="seller-consignments-heading"
            className="washi-h3"
            style={{ margin: "4px 0 0", overflowWrap: "anywhere" }}
          >
            Hồ sơ ký gửi &amp; Đề xuất thẩm định giá ({consignments.length})
          </h2>
        </div>

        <div
          className="washi-seller-filter-bar"
          style={{ borderBottom: "none", paddingBottom: 0 }}
          role="group"
          aria-label="Lọc hồ sơ ký gửi theo trạng thái"
        >
          {[
            ["ALL", "Tất cả"],
            ["SUBMITTED", "Chờ thẩm định"],
            ["PROPOSAL_PENDING", "Chờ phản hồi đề xuất"],
            ["PROPOSAL_ACCEPTED", "Đã chấp thuận"],
            ["OTHER", "Khác"],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`washi-seller-filter-btn ${statusFilter === key ? "is-active" : ""}`}
              aria-pressed={statusFilter === key}
              onClick={() => {
                setStatusFilter(key);
                setPage(1);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="washi-card-warm" style={{ textAlign: "center" }}>
          <p className="washi-body" style={{ margin: 0 }}>
            {consignments.length === 0
              ? "Chưa có hồ sơ ký gửi nào. Chọn vật phẩm ký gửi đã duyệt bên dưới để mở yêu cầu thẩm định đấu giá."
              : "Không có hồ sơ ký gửi nào thuộc nhóm trạng thái này."}
          </p>
        </div>
      ) : (
        <div className="washi-consign-ledger">
          {pagination.items.map((c) => {
            const prod = productById.get(c.productId);
            const proposal = c.latestProposal;
            const canRespondProposal = Boolean(
              proposal && proposal.status === "SUBMITTED",
            );
            const needsInbound = canDeclarePremiumInbound(
              c,
              allowPreFeeInbound,
            );
            const waitingFeeForInbound =
              c.serviceType === "PREMIUM" &&
              !c.physicalCustody &&
              !c.inboundTrackingNumber &&
              !needsInbound &&
              (c.status === "PROPOSAL_ACCEPTED" || c.status === "FEE_PENDING");
            const isBusy = workingReqId === c.id;
            const ship = shipmentDraft[c.id] || {
              carrier: c.inboundCarrier || "",
              tracking: c.inboundTrackingNumber || "",
              notes: "",
            };
            const cardError = cardErrors[c.id];
            const isPendingFeePolicy = c.feePolicyStatus === "PENDING_POLICY";

            return (
              <article
                key={c.id}
                data-consignment-id={c.id}
                className="washi-consign-card"
              >
                <div className="washi-consign-card-head">
                  <div className="washi-inv-item-cell">
                    <InventoryThumbnail src={prod?.image} name={prod?.name || "Hiện vật ký gửi"} />
                    <div style={{ minWidth: 0 }}>
                      <strong className="washi-inv-item-title">
                        {prod?.name || "Hiện vật ký gửi"}
                      </strong>
                      <div
                        className="washi-consign-meta-strip"
                        style={{ marginTop: 4 }}
                      >
                        <span>
                          Gói:{" "}
                          <strong>
                            {c.serviceType === "PREMIUM"
                              ? "Ký gửi kho lưu ký cao cấp"
                              : "Ký gửi trực tuyến"}
                          </strong>
                        </span>
                        {c.targetPrice ? (
                          <span className="washi-mono">
                            Giá kỳ vọng: {money(c.targetPrice)}
                          </span>
                        ) : null}
                        {c.inboundTrackingNumber ? (
                          <span className="washi-mono">
                            Vận đơn gửi kho: {c.inboundTrackingNumber}
                            {c.inboundCarrier ? ` (${c.inboundCarrier})` : ""}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: 6,
                      flexWrap: "wrap",
                      alignItems: "center",
                    }}
                  >
                    <WashiBadge
                      tone={c.serviceType === "PREMIUM" ? "gold" : "info"}
                    >
                      {c.serviceType === "PREMIUM" ? "Ký gửi Cao cấp" : "Ký gửi Trực tuyến"}
                    </WashiBadge>
                    {CONSIGNMENT_STATUS_MAP[c.status] ? (
                      <WashiBadge tone={CONSIGNMENT_STATUS_MAP[c.status].tone}>
                        {CONSIGNMENT_STATUS_MAP[c.status].label}
                      </WashiBadge>
                    ) : (
                      <Badge value={c.status} />
                    )}
                    {c.physicalCustody ? (
                      <WashiBadge tone="success">Đã lưu kho bảo an</WashiBadge>
                    ) : null}
                  </div>
                </div>

                <div className="washi-consign-meta-strip">
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                    }}
                  >
                    <CalendarClock size={13} aria-hidden="true" />
                    <span>Tạo lúc: {formatBackendTime(c.createdAt)}</span>
                  </span>
                  <span>Cập nhật: {formatBackendTime(c.updatedAt)}</span>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      color: "var(--washi-ink)",
                      fontWeight: 500,
                    }}
                  >
                    <PackageCheck size={13} aria-hidden="true" />
                    <span>
                      {getNextAllowedActionLabel(c, allowPreFeeInbound)}
                    </span>
                  </span>
                </div>

                {c.notes ? (
                  <p className="washi-body-sm" style={{ margin: 0 }}>
                    <strong>Ghi chú hồ sơ:</strong> {c.notes}
                  </p>
                ) : null}

                {cardError ? (
                  <div className="washi-checkout-error" role="alert">
                    {cardError}
                  </div>
                ) : null}

                {proposal ? (
                  <div className="washi-proposal-box">
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: 8,
                      }}
                    >
                      <span
                        style={{
                          fontWeight: 700,
                          fontSize: 14,
                          color: "var(--washi-ink)",
                        }}
                      >
                        Đề xuất thẩm định giá v{proposal.versionNumber}
                      </span>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          flexWrap: "wrap",
                        }}
                      >
                        {proposal.respondedAt ? (
                          <span className="washi-body-sm">
                            Phản hồi: {formatBackendTime(proposal.respondedAt)}
                          </span>
                        ) : null}
                        {PROPOSAL_STATUS_MAP[proposal.status] ? (
                          <WashiBadge tone={PROPOSAL_STATUS_MAP[proposal.status].tone}>
                            {PROPOSAL_STATUS_MAP[proposal.status].label}
                          </WashiBadge>
                        ) : (
                          <Badge value={proposal.status} />
                        )}
                      </div>
                    </div>

                    <div className="washi-proposal-grid">
                      <div className="washi-proposal-metric">
                        <span>Định giá thị trường</span>
                        <strong>{money(proposal.marketValuation)}</strong>
                      </div>
                      <div className="washi-proposal-metric">
                        <span>Giá khởi điểm</span>
                        <strong className="is-highlight">
                          {money(proposal.startingPrice)}
                        </strong>
                      </div>
                      <div className="washi-proposal-metric">
                        <span>Giá sàn bảo lưu</span>
                        <strong>{money(proposal.reservePrice)}</strong>
                      </div>
                      <div className="washi-proposal-metric">
                        <span>Giá mua ngay</span>
                        <strong>
                          {proposal.buyNowPrice
                            ? money(proposal.buyNowPrice)
                            : "Không áp dụng"}
                        </strong>
                      </div>
                      <div className="washi-proposal-metric">
                        <span>Phí dịch vụ ước tính</span>
                        <strong>
                          {isPendingFeePolicy
                            ? "Chờ xác nhận chính sách"
                            : money(proposal.serviceFee)}
                        </strong>
                      </div>
                    </div>

                    {isPendingFeePolicy ? (
                      <div className="washi-consign-disclosure">
                        <ShieldCheck
                          size={14}
                          aria-hidden="true"
                          style={{
                            verticalAlign: "text-bottom",
                            marginRight: 6,
                          }}
                        />
                        Biểu phí dịch vụ ký gửi đang chờ chính sách phê duyệt từ
                        hệ thống. Các mức phí sẽ được cập nhật minh bạch khi
                        chính sách có hiệu lực.
                      </div>
                    ) : null}

                    {proposal.appraiserNotes ? (
                      <div className="washi-body-sm">
                        <strong>Ghi chú chuyên viên thẩm định:</strong>{" "}
                        {proposal.appraiserNotes}
                      </div>
                    ) : null}

                    {proposal.sellerFeedback ? (
                      <div
                        className="washi-body-sm"
                        style={{ color: "var(--washi-vermilion-hover)" }}
                      >
                        <strong>Phản hồi đã gửi từ Người bán:</strong>{" "}
                        {proposal.sellerFeedback}
                      </div>
                    ) : null}

                    {canRespondProposal ? (
                      <div className="washi-proposal-actions">
                        <WashiButton
                          type="button"
                          variant="primary"
                          size="sm"
                          disabled={isBusy}
                          loading={isBusy}
                          onClick={() => onAcceptProposal(c.id, proposal.id)}
                        >
                          Chấp nhận đề xuất
                        </WashiButton>
                        <input
                          type="text"
                          className="washi-proposal-feedback-input"
                          aria-label="Lý do yêu cầu thẩm định lại"
                          placeholder="Nhập phản hồi điều chỉnh giá (tối thiểu 10 ký tự)"
                          value={rejectDraft[c.id] || ""}
                          onChange={(e) =>
                            onRejectDraftChange(c.id, e.target.value)
                          }
                        />
                        <WashiButton
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => onRejectProposal(c.id, proposal.id)}
                        >
                          Yêu cầu thẩm định lại
                        </WashiButton>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {waitingFeeForInbound ? (
                  <div className="washi-consign-disclosure">
                    <ShieldCheck
                      size={14}
                      aria-hidden="true"
                      style={{
                        verticalAlign: "text-bottom",
                        marginRight: 6,
                      }}
                    />
                    Đề xuất đã được chấp thuận. Sau khi phí dịch vụ kiểm định kho
                    được xác nhận thanh toán, biểu mẫu khai báo vận đơn gửi hiện
                    vật về kho bảo an Torii sẽ được mở tại đây.
                  </div>
                ) : null}

                {needsInbound ? (
                  <div className="washi-inbound-box">
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        fontWeight: 700,
                        fontSize: 13.5,
                      }}
                    >
                      <Truck size={16} aria-hidden="true" />
                      <span>
                        Gửi hiện vật về kho lưu ký bảo an (Ký gửi Premium):
                      </span>
                    </div>
                    <p
                      className="washi-body-sm"
                      style={{ margin: 0, color: "#261900" }}
                    >
                      Khai báo mã vận đơn sau khi bạn gửi hiện vật về kho Torii
                      để bộ phận Vận hành tiếp nhận và lập biên bản nhập kho.
                    </p>
                    <div className="washi-inbound-form">
                      <input
                        type="text"
                        className="washi-inbound-input"
                        aria-label="Đơn vị vận chuyển hiện vật"
                        placeholder="Đơn vị vận chuyển"
                        value={ship.carrier}
                        onChange={(e) =>
                          onShipmentDraftChange(c.id, {
                            ...ship,
                            carrier: e.target.value,
                          })
                        }
                      />
                      <input
                        type="text"
                        className="washi-inbound-input"
                        aria-label="Mã vận đơn gửi kho"
                        placeholder="Mã vận đơn gửi kho"
                        value={ship.tracking}
                        onChange={(e) =>
                          onShipmentDraftChange(c.id, {
                            ...ship,
                            tracking: e.target.value,
                          })
                        }
                      />
                      <WashiButton
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={isBusy}
                        loading={isBusy}
                        onClick={() => onSubmitInbound(c.id)}
                      >
                        Xác nhận đã gửi kho
                      </WashiButton>
                    </div>
                  </div>
                ) : null}

                {/* Visual Seller Custody Timeline (distinct ONLINE vs PREMIUM stages) */}
                <div className="wms-custody-timeline" aria-label="Tiến trình hồ sơ ký gửi và lưu ký">
                  {buildSellerCustodyTimeline(c, custodyById[c.id]).map((step) => (
                    <div
                      key={step.key}
                      className={`wms-timeline-step ${
                        step.state === "done"
                          ? "is-done"
                          : step.state === "current"
                          ? "is-current"
                          : step.state === "alert"
                          ? "is-alert"
                          : ""
                      }`}
                    >
                      <strong style={{ fontSize: "0.75rem" }}>{step.label}</strong>
                      <span style={{ fontSize: "0.7rem", opacity: 0.9 }}>
                        {step.note ||
                          (step.state === "done"
                            ? "Hoàn tất"
                            : step.state === "current"
                            ? "Đang thực hiện"
                            : step.state === "alert"
                            ? "Cần chú ý"
                            : "Chờ bước trước")}
                      </span>
                    </div>
                  ))}
                </div>

                {c.serviceType === "PREMIUM" ? (
                  <div style={{ marginTop: 6, paddingTop: 10, borderTop: "1px solid var(--washi-border-subtle)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                      <span className="washi-body-sm" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 600 }}>
                        <Camera size={14} aria-hidden="true" />
                        <span>Chi tiết lưu ký bảo an &amp; Ảnh kiểm định được chia sẻ</span>
                      </span>
                      <WashiButton
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={custodyLoadingId === c.id}
                        onClick={() => void toggleSellerCustody(c.id)}
                      >
                        {custodyLoadingId === c.id
                          ? "Đang tải..."
                          : custodyById[c.id]
                          ? "Ẩn chi tiết lưu ký"
                          : "Xem tiến độ lưu ký"}
                      </WashiButton>
                    </div>
                    {custodyErrorById[c.id] ? (
                      <p className="washi-body-sm" role="alert" style={{ color: "var(--washi-vermilion)", marginTop: 6 }}>
                        {custodyErrorById[c.id]}
                      </p>
                    ) : null}
                    {custodyById[c.id] ? (
                      <div
                        style={{
                          marginTop: 10,
                          padding: 12,
                          borderRadius: 8,
                          background: "var(--washi-warm)",
                          border: "1px solid var(--washi-border)",
                          display: "flex",
                          flexDirection: "column",
                          gap: 8,
                        }}
                      >
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                          <WashiBadge tone="info">
                            Lưu ký: {CUSTODY_LABELS[custodyById[c.id].custodyStatus]}
                          </WashiBadge>
                          <WashiBadge tone={custodyById[c.id].discrepancyOpen ? "danger" : "success"}>
                            Kiểm định: {INSPECTION_LABELS[custodyById[c.id].inspectionStatus]}
                          </WashiBadge>
                          {custodyById[c.id].conditionGrade ? (
                            <WashiBadge tone="neutral">
                              Phân hạng: {formatConditionGrade(custodyById[c.id].conditionGrade)}
                            </WashiBadge>
                          ) : null}
                        </div>
                        {custodyById[c.id].conditionSummary ? (
                          <p className="washi-body-sm" style={{ margin: 0 }}>
                            <strong>Nhận xét kiểm định:</strong> {custodyById[c.id].conditionSummary}
                          </p>
                        ) : null}
                        {custodyById[c.id].permittedEvidence.length > 0 ? (
                          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))", gap: 8 }}>
                            {custodyById[c.id].permittedEvidence.map((ev) => (
                              <figure key={ev.id} style={{ margin: 0, background: "#fff", border: "1px solid var(--washi-border)", borderRadius: 6, overflow: "hidden" }}>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setLightboxImg({
                                      url: ev.fileUrl,
                                      title: EVIDENCE_TYPE_LABELS[ev.evidenceType],
                                      caption: ev.caption,
                                    })
                                  }
                                  style={{ padding: 0, border: "none", background: "transparent", cursor: "zoom-in", display: "block", width: "100%" }}
                                  aria-label={`Phóng to ảnh ${EVIDENCE_TYPE_LABELS[ev.evidenceType]}`}
                                >
                                  <img
                                    src={ev.fileUrl}
                                    alt={ev.caption || EVIDENCE_TYPE_LABELS[ev.evidenceType]}
                                    style={{ width: "100%", aspectRatio: "4/3", objectFit: "cover", display: "block" }}
                                  />
                                </button>
                                <figcaption style={{ padding: "4px 6px", fontSize: 11, color: "var(--washi-ink-secondary)" }}>
                                  {EVIDENCE_TYPE_LABELS[ev.evidenceType]}
                                </figcaption>
                              </figure>
                            ))}
                          </div>
                        ) : (
                          <p className="washi-body-sm" style={{ margin: 0, color: "var(--washi-ink-muted)" }}>
                            Chưa có ảnh kiểm định được chia sẻ cho hồ sơ này.
                          </p>
                        )}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </article>
            );
          })}
          <PageNavigation {...pagination} noun="hồ sơ ký gửi" onChange={setPage} />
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
              <WashiButton type="button" variant="outline" size="sm" onClick={() => setLightboxImg(null)}>
                Đóng phóng to
              </WashiButton>
            </div>
            <img src={lightboxImg.url} alt={lightboxImg.caption || lightboxImg.title} />
            {lightboxImg.caption && (
              <p className="washi-body-sm" style={{ margin: 0 }}>
                {lightboxImg.caption}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
