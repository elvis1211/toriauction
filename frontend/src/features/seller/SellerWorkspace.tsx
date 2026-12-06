import { useState, useEffect, useCallback, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Plus,
  Package,
  ClipboardCheck,
  Store,
  CircleDollarSign,
  ShieldCheck,
  AlertCircle,
  RefreshCw,
  ArrowRight,
} from "lucide-react";
import { useLab, useUser } from "../../lab/store";
import type { Product } from "../../lab/domain";
import { Modal, money, text } from "../../lab/ui";
import { sellerRevenueMetrics } from "../../lab/domain";
import { MOCK_MODE } from "../../lab/services/labService";
import {
  sprintBApi,
  type ProductInventoryDTO,
} from "../../services/api/sprintBApi";
import {
  sprintCApi,
  type ConsignmentResponseDTO,
} from "../../services/api/sprintCApi";
import {
  orderApi,
  type OrderResponseDTO,
  type PayoutResponseDTO,
} from "../../services/api/orderApi";
import { auctionApi } from "../../services/api/auctionApi";
import { WashiBadge, WashiButton } from "../../shared/ui/WashiPrimitives";

import { ProductList } from "./products/ProductList";
import { ProductCreateForm } from "./products/ProductCreateForm";
import { ConsignmentModal } from "./consignment/ConsignmentModal";
import {
  canDeclarePremiumInbound,
  ConsignmentList,
  type InboundShipmentDraft,
} from "./consignment/ConsignmentList";
import {
  acceptMockProposal,
  getMockConsignments,
  rejectMockProposal,
  submitMockInboundShipment,
} from "./consignment/mockConsignmentStore";
import { SellerOrderList } from "./orders/SellerOrderList";
import { SellerFinanceOverview } from "./finance/SellerFinanceOverview";
import { sumPaidPayouts } from "./finance/payoutSummary";

function toProductView(dto: ProductInventoryDTO, sellerId: string): Product {
  return {
    id: dto.id,
    seller: sellerId,
    category: dto.categoryName || "Danh mục khác",
    kind: dto.kind,
    name: dto.name,
    description: dto.description || "",
    condition: (dto.condition as Product["condition"]) || "NEW",
    brand: dto.brand || "",
    serial: dto.serial || undefined,
    custody: (dto.custody as Product["custody"]) || "SELLER",
    requestedCustody: (dto.custody as Product["requestedCustody"]) || undefined,
    custodyStatus: (dto.custodyStatus as Product["custodyStatus"]) || undefined,
    image: dto.imageUrl || dto.images?.[0] || "",
    images: dto.images || [],
    price: Number(dto.price || 0),
    stock: Number(dto.stock || 0),
    reserved: Number(dto.reserved || 0),
    allocated: Number(dto.allocated || 0),
    sold: Number(dto.sold || 0),
    moderation: dto.moderation,
    rejectionNote: dto.rejectionNote,
    paused: Boolean(dto.paused),
  };
}

export function SellerWorkspace() {
  const { state, run, busy, now, notify } = useLab();
  const u = useUser()!;
  const [params, setParams] = useSearchParams();
  const section = params.get("tab");
  const tab =
    section === "consignment" || section === "orders" || section === "finance"
      ? section
      : "inventory";
  const setTab = (next: typeof tab) =>
    setParams({ tab: next }, { replace: true });

  const [kind, setKind] = useState<"FIXED" | "CONSIGNMENT">("FIXED");
  const [consignSubTab, setConsignSubTab] = useState<"requests" | "items">("requests");
  const [modFilter, setModFilter] = useState<string>("ALL");
  const [orderFilter, setOrderFilter] = useState<string>("ALL");
  const [edit, setEdit] = useState<Product | null | undefined>(undefined);
  const [auctionReqProduct, setAuctionReqProduct] = useState<Product | null>(
    null,
  );

  // Real Backend & Consignment State
  const [realProducts, setRealProducts] = useState<Product[]>([]);
  const [consignments, setConsignments] = useState<ConsignmentResponseDTO[]>(
    () => (MOCK_MODE && u?.id ? getMockConsignments(u.id) : []),
  );
  const [realOrders, setRealOrders] = useState<OrderResponseDTO[]>([]);
  const [payouts, setPayouts] = useState<PayoutResponseDTO[]>();
  const [walletBalance, setWalletBalance] = useState<number>();
  const [loadingReal, setLoadingReal] = useState<boolean>(!MOCK_MODE);
  const [loadError, setLoadError] = useState<string>("");

  // Consignment inline action state
  const [workingReqId, setWorkingReqId] = useState<string | null>(null);
  const actionLockRef = useRef(false);
  const [cardErrors, setCardErrors] = useState<Record<string, string>>({});
  const [rejectDraft, setRejectDraft] = useState<Record<string, string>>({});
  const [shipmentDraft, setShipmentDraft] = useState<
    Record<string, InboundShipmentDraft>
  >({});

  const loadSellerData = useCallback(async () => {
    if (MOCK_MODE) {
      setConsignments(u?.id ? getMockConsignments(u.id) : []);
      return;
    }
    setLoadingReal(true);
    setLoadError("");
    try {
      const [invRes, consRes, ordRes, payRes, walRes] =
        await Promise.allSettled([
          sprintBApi.getInventory(),
          sprintCApi.getMyConsignmentRequests(),
          orderApi.getSellerOrders(),
          orderApi.getSellerPayouts(),
          auctionApi.buyerGetWallet(),
        ]);

      if (invRes.status === "fulfilled") {
        setRealProducts(invRes.value.map((d) => toProductView(d, u?.id || "")));
      } else {
        setLoadError(
          invRes.reason?.message || "Không thể tải kho hàng thực tế.",
        );
      }

      if (consRes.status === "fulfilled") setConsignments(consRes.value);
      if (ordRes.status === "fulfilled") {
        const val = ordRes.value;
        setRealOrders(Array.isArray(val) ? val : val?.data || []);
      }
      if (payRes.status === "fulfilled") {
        const val = payRes.value;
        setPayouts(Array.isArray(val) ? val : val?.data || []);
      }
      setWalletBalance(
        walRes.status === "fulfilled"
          ? Number(walRes.value.availableBalance)
          : undefined,
      );
      if (payRes.status === "rejected") setPayouts(undefined);
    } catch (e) {
      setLoadError(
        (e instanceof Error ? e.message : "") ||
          "Lỗi đồng bộ dữ liệu Seller.",
      );
    } finally {
      setLoadingReal(false);
    }
  }, [u?.id]);

  useEffect(() => {
    void loadSellerData();
  }, [loadSellerData]);

  const products = MOCK_MODE
    ? state.products.filter((p) => p.seller === u?.id)
    : realProducts;
  const simOrders = state.orders.filter((o) => o.seller === u?.id);
  const simRev = sellerRevenueMetrics(state, u?.id || "");

  const isKycVerified =
    u?.identityStatus === "VERIFIED" || u?.identity === "VERIFIED";
  const awaitingOrderCount = MOCK_MODE
    ? simOrders.filter((o) => o.status === "AWAITING_SELLER").length
    : realOrders.filter((o) => o.status === "AWAITING_SELLER").length;
  const settledRevenueDisplay = MOCK_MODE
    ? simRev.settledRevenue
    : payouts && sumPaidPayouts(payouts).net;

  const productNameById = new Map(products.map((p) => [p.id, p]));
  const consignedProductIds = new Set(consignments.map((c) => c.productId));

  const pendingProposalCount = consignments.filter(
    (c) => c.latestProposal?.status === "SUBMITTED",
  ).length;
  const needsInboundCount = consignments.filter((c) =>
    canDeclarePremiumInbound(c, MOCK_MODE),
  ).length;
  const rejectedProductCount = products.filter(
    (p) => p.moderation === "REJECTED",
  ).length;
  const hasPriorityTasks =
    awaitingOrderCount > 0 ||
    pendingProposalCount > 0 ||
    needsInboundCount > 0 ||
    rejectedProductCount > 0;

  const handlePauseToggle = async (productId: string, nextPaused: boolean) => {
    if (MOCK_MODE) {
      await run({ type: "pause", product: productId }).catch(() => {});
      return;
    }
    try {
      await sprintBApi.pauseProduct(productId, nextPaused);
      notify(
        nextPaused
          ? "Đã tạm dừng hiển thị sản phẩm trên sàn."
          : "Đã mở bán lại sản phẩm.",
      );
      await loadSellerData();
    } catch (e) {
      notify(
        (e instanceof Error ? e.message : "") ||
          "Không thể cập nhật trạng thái tạm dừng.",
      );
    }
  };

  const clearCardError = (reqId: string) =>
    setCardErrors((prev) => {
      if (!prev[reqId]) return prev;
      const next = { ...prev };
      delete next[reqId];
      return next;
    });

  const handleAcceptProposal = async (reqId: string, proposalId: string) => {
    if (actionLockRef.current) return;
    actionLockRef.current = true;
    setWorkingReqId(reqId);
    clearCardError(reqId);
    try {
      if (MOCK_MODE) {
        acceptMockProposal(u?.id || "seller", reqId, proposalId);
      } else {
        await sprintCApi.acceptProposal(reqId, proposalId);
      }
      notify("Đã chấp thuận đề xuất định giá đấu giá!");
      await loadSellerData();
    } catch (e) {
      const msg =
        (e instanceof Error ? e.message : "") ||
        "Không thể chấp thuận đề xuất.";
      setCardErrors((prev) => ({ ...prev, [reqId]: msg }));
      notify(msg);
    } finally {
      actionLockRef.current = false;
      setWorkingReqId(null);
    }
  };

  const handleRejectProposal = async (reqId: string, proposalId: string) => {
    const fb = (rejectDraft[reqId] || "").trim();
    if (fb.length < 10) {
      const msg =
        "Vui lòng nhập phản hồi mong muốn điều chỉnh giá tối thiểu 10 ký tự.";
      setCardErrors((prev) => ({ ...prev, [reqId]: msg }));
      notify(msg);
      return;
    }
    if (actionLockRef.current) return;
    actionLockRef.current = true;
    setWorkingReqId(reqId);
    clearCardError(reqId);
    try {
      if (MOCK_MODE) {
        rejectMockProposal(u?.id || "seller", reqId, proposalId, fb);
      } else {
        await sprintCApi.rejectProposal(reqId, proposalId, fb);
      }
      notify("Đã gửi yêu cầu định giá lại cho bộ phận Đấu giá.");
      setRejectDraft((prev) => ({ ...prev, [reqId]: "" }));
      await loadSellerData();
    } catch (e) {
      const msg =
        (e instanceof Error ? e.message : "") ||
        "Không thể gửi phản hồi từ chối đề xuất.";
      setCardErrors((prev) => ({ ...prev, [reqId]: msg }));
      notify(msg);
    } finally {
      actionLockRef.current = false;
      setWorkingReqId(null);
    }
  };

  const handleSubmitInbound = async (reqId: string) => {
    const draft = shipmentDraft[reqId] || {
      carrier: "",
      tracking: "",
      notes: "",
    };
    if (!draft.carrier.trim() || !draft.tracking.trim()) {
      const msg = "Vui lòng nhập đơn vị vận chuyển và mã vận đơn gửi kho.";
      setCardErrors((prev) => ({ ...prev, [reqId]: msg }));
      notify(msg);
      return;
    }
    if (actionLockRef.current) return;
    actionLockRef.current = true;
    setWorkingReqId(reqId);
    clearCardError(reqId);
    try {
      if (MOCK_MODE) {
        submitMockInboundShipment(
          u?.id || "seller",
          reqId,
          draft.tracking.trim(),
          draft.carrier.trim(),
          draft.notes.trim() || undefined,
        );
      } else {
        await sprintCApi.submitInboundShipment(
          reqId,
          draft.tracking.trim(),
          draft.carrier.trim(),
          draft.notes.trim() || undefined,
        );
      }
      notify("Đã khai báo vận đơn gửi hàng về kho bảo an thành công.");
      await loadSellerData();
    } catch (e) {
      const msg =
        (e instanceof Error ? e.message : "") ||
        "Không thể lưu thông tin vận đơn gửi kho.";
      setCardErrors((prev) => ({ ...prev, [reqId]: msg }));
      notify(msg);
    } finally {
      actionLockRef.current = false;
      setWorkingReqId(null);
    }
  };

  return (
    <main className="washi-container washi-seller-page">
      {/* 1. Editorial Curatorial Header & Seller Identity — Figma 1:9733 */}
      <header className="washi-seller-hero">
        <div className="washi-seller-hero-copy">
          <span className="washi-micro-label">
            SELLER CENTER · KHÔNG GIAN BÁN HÀNG TORII
          </span>
          <h1 className="washi-seller-hero-title">
            Xin chào, {u?.shopName || u?.name || "Người bán"}.
          </h1>
          <p className="washi-seller-hero-desc">
            Quản lý kho bán trực tiếp, hồ sơ ký gửi đấu giá, đơn hàng và sao kê
            giải ngân từ dữ liệu hệ thống.
          </p>
          <div className="washi-seller-identity-meta">
            <WashiBadge tone="neutral">
              Vai trò hiện tại: {text(u?.role || "SELLER")}
            </WashiBadge>
            <WashiBadge tone={isKycVerified ? "success" : "warning"}>
              {isKycVerified ? "KYC đã xác thực" : "Chưa xác thực KYC"}
            </WashiBadge>
          </div>
        </div>

        <div className="washi-seller-hero-actions">
          {!MOCK_MODE ? (
            <WashiButton
              type="button"
              variant="outline"
              size="md"
              loading={loadingReal}
              icon={<RefreshCw size={15} aria-hidden="true" />}
              onClick={() => void loadSellerData()}
            >
              {loadingReal ? "Đang tải..." : "Làm mới"}
            </WashiButton>
          ) : null}

          <Link
            to="/seller/onboarding"
            className={`washi-kyc-chip ${isKycVerified ? "is-verified" : "is-pending"}`}
          >
            <ShieldCheck size={16} aria-hidden="true" />
            <span>
              {isKycVerified
                ? "Hồ sơ KYC đã duyệt"
                : "Xác thực danh tính KYC"}
            </span>
          </Link>

          <WashiButton
            type="button"
            variant="primary"
            size="md"
            icon={<Plus size={16} aria-hidden="true" />}
            onClick={() => setEdit(null)}
          >
            Thêm sản phẩm mới
          </WashiButton>
        </div>
      </header>

      {/* KYC Gate Notice */}
      {!isKycVerified ? (
        <div role="alert" className="washi-seller-alert">
          <div className="washi-seller-alert-body">
            <AlertCircle size={20} aria-hidden="true" style={{ flexShrink: 0 }} />
            <span>
              Tài khoản Người bán cần hoàn thành{" "}
              <strong>Xác thực danh tính (KYC)</strong> để mở bán sản phẩm và ký
              gửi đấu giá theo quy định nền tảng.
            </span>
          </div>
          <Link
            to="/seller/onboarding"
            className="washi-btn washi-btn-secondary washi-btn-sm"
          >
            Đi đến trang KYC <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      ) : null}

      {loadError ? (
        <div role="alert" className="washi-seller-alert is-danger">
          <div className="washi-seller-alert-body">
            <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
            <span>{loadError}</span>
          </div>
          <WashiButton
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadSellerData()}
          >
            Thử lại
          </WashiButton>
        </div>
      ) : null}

      {/* 2. Compact 4-Card Real-Data KPI Matrix */}
      <section
        className="washi-seller-kpi-grid"
        aria-label="Chỉ số vận hành Người bán"
      >
        <button
          type="button"
          className={`washi-seller-kpi-card ${tab === "inventory" && modFilter === "ALL" ? "is-active" : ""}`}
          onClick={() => {
            setTab("inventory");
            setModFilter("ALL");
          }}
        >
          <span className="washi-seller-kpi-icon tone-vermilion" aria-hidden="true">
            <Package size={20} />
          </span>
          <span className="washi-seller-kpi-copy">
            <span className="washi-seller-kpi-label">Vật phẩm trong kho</span>
            <strong className="washi-seller-kpi-value">{products.length}</strong>
          </span>
        </button>

        <button
          type="button"
          className={`washi-seller-kpi-card ${tab === "orders" && orderFilter === "AWAITING" ? "is-active" : ""}`}
          onClick={() => {
            setTab("orders");
            setOrderFilter("AWAITING");
          }}
        >
          <span className="washi-seller-kpi-icon tone-gold" aria-hidden="true">
            <ClipboardCheck size={20} />
          </span>
          <span className="washi-seller-kpi-copy">
            <span className="washi-seller-kpi-label">Đơn chờ xác nhận</span>
            <strong className="washi-seller-kpi-value">
              {awaitingOrderCount}
            </strong>
          </span>
        </button>

        <button
          type="button"
          className={`washi-seller-kpi-card ${tab === "finance" ? "is-active" : ""}`}
          onClick={() => setTab("finance")}
        >
          <span className="washi-seller-kpi-icon tone-emerald" aria-hidden="true">
            <CircleDollarSign size={20} />
          </span>
          <span className="washi-seller-kpi-copy">
            <span className="washi-seller-kpi-label">Doanh thu giải ngân</span>
            <strong className="washi-seller-kpi-value">
              {settledRevenueDisplay === undefined
                ? "Chưa có dữ liệu"
                : money(settledRevenueDisplay)}
            </strong>
          </span>
        </button>

        <button
          type="button"
          className={`washi-seller-kpi-card ${tab === "consignment" ? "is-active" : ""}`}
          onClick={() => setTab("consignment")}
        >
          <span className="washi-seller-kpi-icon tone-info" aria-hidden="true">
            <Store size={20} />
          </span>
          <span className="washi-seller-kpi-copy">
            <span className="washi-seller-kpi-label">
              Hồ sơ ký gửi ({consignments.length}) · Uy tín
            </span>
            <strong className="washi-seller-kpi-value">
              {typeof u?.sellerScore === "number"
                ? `${u.sellerScore} / 100`
                : "Chưa có dữ liệu"}
            </strong>
          </span>
        </button>
      </section>

      {/* 3. Real-Data Priority Action Strip (only shown when real pending items exist) */}
      {hasPriorityTasks ? (
        <section
          className="washi-seller-priority-strip"
          aria-label="Việc cần xử lý ngay"
        >
          <span className="washi-micro-label">VIỆC CẦN XỬ LÝ NGAY</span>
          <div className="washi-seller-priority-list">
            {awaitingOrderCount > 0 ? (
              <button
                type="button"
                className="washi-seller-priority-pill"
                onClick={() => {
                  setTab("orders");
                  setOrderFilter("AWAITING");
                }}
              >
                <WashiBadge tone="warning">{awaitingOrderCount}</WashiBadge>
                <span>Đơn hàng chờ Seller xác nhận</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            ) : null}

            {pendingProposalCount > 0 ? (
              <button
                type="button"
                className="washi-seller-priority-pill"
                onClick={() => setTab("consignment")}
              >
                <WashiBadge tone="vermilion">{pendingProposalCount}</WashiBadge>
                <span>Đề xuất định giá chờ phản hồi</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            ) : null}

            {needsInboundCount > 0 ? (
              <button
                type="button"
                className="washi-seller-priority-pill"
                onClick={() => setTab("consignment")}
              >
                <WashiBadge tone="gold">{needsInboundCount}</WashiBadge>
                <span>Hồ sơ Premium chờ khai báo gửi kho</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            ) : null}

            {rejectedProductCount > 0 ? (
              <button
                type="button"
                className="washi-seller-priority-pill"
                onClick={() => {
                  setTab("inventory");
                  setModFilter("REJECTED");
                }}
              >
                <WashiBadge tone="danger">{rejectedProductCount}</WashiBadge>
                <span>Sản phẩm bị từ chối cần chỉnh sửa</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* 4. URL-Synced Workspace Tabs */}
      <nav
        className="washi-seller-tabs"
        aria-label="Phân khu Kênh Người Bán"
      >
        {(
          [
            ["inventory", `Kho hàng (${products.length})`],
            ["consignment", `Ký gửi đấu giá (${consignments.length})`],
            [
              "orders",
              `Đơn hàng (${MOCK_MODE ? simOrders.length : realOrders.length})`,
            ],
            ["finance", "Tài chính & Giải ngân"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`washi-seller-tab ${tab === key ? "is-active" : ""}`}
            aria-current={tab === key ? "page" : undefined}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </nav>

      {/* Tab 1: Inventory — Figma 1:10103 */}
      {tab === "inventory" ? (
        <section
          style={{ display: "flex", flexDirection: "column", gap: 16 }}
          aria-label="Quản lý kho sản phẩm"
        >
          <div
            className="washi-seller-subtabs"
            role="group"
            aria-label="Phân loại kho sản phẩm"
          >
            <button
              type="button"
              className={`washi-seller-subtab ${kind === "FIXED" ? "is-active" : ""}`}
              aria-pressed={kind === "FIXED"}
              onClick={() => setKind("FIXED")}
            >
              Kho bán trực tiếp (
              {products.filter((p) => p.kind === "FIXED").length})
            </button>
            <button
              type="button"
              className={`washi-seller-subtab is-gold ${kind === "CONSIGNMENT" ? "is-active" : ""}`}
              aria-pressed={kind === "CONSIGNMENT"}
              onClick={() => setKind("CONSIGNMENT")}
            >
              Kho ký gửi đấu giá (
              {products.filter((p) => p.kind === "CONSIGNMENT").length})
            </button>
          </div>

          <ProductList
            products={products}
            kind={kind}
            moderationFilter={modFilter}
            onModerationFilterChange={setModFilter}
            busy={busy || loadingReal}
            consignedProductIds={consignedProductIds}
            onEdit={(p) => setEdit(p)}
            onPauseToggle={handlePauseToggle}
            onRequestAuction={(p) => setAuctionReqProduct(p)}
          />
        </section>
      ) : null}

      {/* Tab 2: Consignment — separated into clean sub-tabs to avoid duplicate stacked tables */}
      {tab === "consignment" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            className="washi-seller-subtabs"
            role="group"
            aria-label="Phân mục ký gửi đấu giá"
          >
            <button
              type="button"
              className={`washi-seller-subtab ${consignSubTab === "requests" ? "is-active" : ""}`}
              aria-pressed={consignSubTab === "requests"}
              onClick={() => setConsignSubTab("requests")}
            >
              Hồ sơ ký gửi &amp; Lưu ký ({consignments.length})
            </button>
            <button
              type="button"
              className={`washi-seller-subtab is-gold ${consignSubTab === "items" ? "is-active" : ""}`}
              aria-pressed={consignSubTab === "items"}
              onClick={() => setConsignSubTab("items")}
            >
              Vật phẩm ký gửi đã đăng ({products.filter((p) => p.kind === "CONSIGNMENT").length})
            </button>
          </div>

          {consignSubTab === "requests" ? (
            <ConsignmentList
              consignments={consignments}
              productById={productNameById}
              workingReqId={workingReqId}
              allowPreFeeInbound={MOCK_MODE}
              cardErrors={cardErrors}
              rejectDraft={rejectDraft}
              onRejectDraftChange={(reqId, value) => {
                clearCardError(reqId);
                setRejectDraft((prev) => ({ ...prev, [reqId]: value }));
              }}
              shipmentDraft={shipmentDraft}
              onShipmentDraftChange={(reqId, draft) => {
                clearCardError(reqId);
                setShipmentDraft((prev) => ({ ...prev, [reqId]: draft }));
              }}
              onAcceptProposal={(reqId, proposalId) =>
                void handleAcceptProposal(reqId, proposalId)
              }
              onRejectProposal={(reqId, proposalId) =>
                void handleRejectProposal(reqId, proposalId)
              }
              onSubmitInbound={(reqId) => void handleSubmitInbound(reqId)}
            />
          ) : (
            <section
              style={{ display: "flex", flexDirection: "column", gap: 12 }}
              aria-labelledby="seller-consigned-items-heading"
            >
              <div>
                <span className="washi-micro-label">KHO KÝ GỬI</span>
                <h3
                  id="seller-consigned-items-heading"
                  className="washi-h3"
                  style={{ margin: "4px 0 0" }}
                >
                  Vật phẩm ký gửi đã đăng
                </h3>
              </div>
              <ProductList
                products={products}
                kind="CONSIGNMENT"
                busy={busy || loadingReal}
                consignedProductIds={consignedProductIds}
                onEdit={(p) => setEdit(p)}
                onPauseToggle={handlePauseToggle}
                onRequestAuction={(p) => setAuctionReqProduct(p)}
              />
            </section>
          )}
        </div>
      ) : null}

      {/* Tab 3: Orders (Preserved) */}
      {tab === "orders" ? (
        <SellerOrderList
          orders={simOrders}
          realOrders={MOCK_MODE ? undefined : realOrders}
          filter={orderFilter}
          onFilterChange={setOrderFilter}
          onReload={loadSellerData}
          busy={busy || loadingReal}
        />
      ) : null}

      {/* Tab 4: Finance (Preserved) */}
      {tab === "finance" ? (
        <SellerFinanceOverview
          state={state}
          sellerId={u?.id || ""}
          orders={simOrders}
          now={now}
          payouts={MOCK_MODE ? undefined : payouts}
          walletBalance={walletBalance}
        />
      ) : null}

      {/* Modals — Figma 1:9424 & 1:10569 */}
      {edit !== undefined ? (
        <Modal
          title={edit ? "Chỉnh sửa hồ sơ sản phẩm" : "Đăng vật phẩm mới"}
          onClose={() => setEdit(undefined)}
        >
          <ProductCreateForm
            product={edit}
            defaultKind={tab === "consignment" ? "CONSIGNMENT" : kind}
            onCancel={() => setEdit(undefined)}
            onDone={() => {
              setEdit(undefined);
              void loadSellerData();
            }}
          />
        </Modal>
      ) : null}

      {auctionReqProduct ? (
        <Modal
          title={`Yêu cầu dịch vụ đấu giá · ${auctionReqProduct.name}`}
          onClose={() => setAuctionReqProduct(null)}
        >
          <ConsignmentModal
            product={auctionReqProduct}
            onClose={() => setAuctionReqProduct(null)}
            onSuccess={() => {
              void loadSellerData();
              setTab("consignment");
            }}
          />
        </Modal>
      ) : null}
    </main>
  );
}

export default SellerWorkspace;
