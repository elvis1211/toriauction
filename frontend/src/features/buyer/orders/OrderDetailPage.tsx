import { redirectToVnpay } from "../checkout/vnpayRedirect";
import { StatusBadge } from "../../../shared/ui";
import {
  formatReturnRecipient,
  mapOrderShipping,
  mapPaymentLifecycleState,
  mapReturnLifecycleStatus,
  shippingCarrierLabel,
} from "../../../shared/presentation/statusMapper";
import { useState, useEffect, useCallback } from "react";
import { useParams, Link, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  MapPin,
  Package,
  RefreshCw,
  ShieldAlert,
  Truck,
} from "lucide-react";
import { useLab, useUser } from "../../../lab/store";
import { Badge, money, Modal, text } from "../../../lab/ui";
import { ProductImage } from "../../../components/common/ProductImage";
import { MOCK_MODE } from "../../../lab/services/labService";
import {
  orderApi,
  type OrderResponseDTO,
  type ReturnResponseDTO,
  type ReturnReason,
} from "../../../services/api/orderApi";
import { mapLabOrderReturnToDtos, mapLabOrderToDto } from "./mockOrderAdapter";

export function canRequestOrderReturn(
  order: Pick<OrderResponseDTO, "status" | "shippingStatus">,
  returns: readonly Pick<ReturnResponseDTO, "status">[],
  seller: boolean,
  returnsFailed: boolean,
) {
  return (
    !seller &&
    !returnsFailed &&
    (order.status === "DELIVERED" ||
      order.status === "COMPLETED" ||
      order.shippingStatus === "DELIVERED") &&
    returns.every(({ status }) => status === "REJECTED")
  );
}

export function OrderDetailPage() {
  const [paymentError, setPaymentError] = useState<string>(
    useLocation().state?.paymentInitError ?? "",
  );
  const { id } = useParams<{ id: string }>();
  const { state, run, notify } = useLab();
  const user = useUser();
  const seller = user?.role === "SELLER";

  const [realOrder, setRealOrder] = useState<OrderResponseDTO | null>(null);
  const [realReturns, setRealReturns] = useState<ReturnResponseDTO[]>([]);
  const [returnsFailed, setReturnsFailed] = useState(false);
  const [loading, setLoading] = useState<boolean>(!MOCK_MODE);
  const [working, setWorking] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const [returnModal, setReturnModal] = useState(false);
  const [returnReasonType, setReturnReasonType] = useState<ReturnReason>("DEFECTIVE");
  const [returnDescription, setReturnDescription] = useState("");
  const [returnEvidenceUrl, setReturnEvidenceUrl] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [showCancelBox, setShowCancelBox] = useState(false);

  const loadOrder = useCallback(async () => {
    if (!id) return;
    if (MOCK_MODE) {
      setLoading(false);
      setReturnsFailed(false);
      setError("");
      return;
    }
    setLoading(true);
    setRealReturns([]);
    setReturnsFailed(false);
    setError("");
    try {
      const [ordRes, retRes] = await Promise.allSettled([
        seller ? orderApi.getSellerOrderById(id) : orderApi.getBuyerOrderById(id),
        seller ? Promise.resolve(null) : orderApi.getBuyerReturns(id),
      ]);
      if (ordRes.status === "fulfilled" && ordRes.value.data) {
        setRealOrder(ordRes.value.data);
      } else {
        setRealOrder(null);
        if (ordRes.status === "rejected") throw ordRes.reason;
      }
      if (retRes.status === "fulfilled") {
        setRealReturns(retRes.value?.data ?? []);
      } else {
        setReturnsFailed(true);
      }
    } catch (e) {
      setError(
        (e instanceof Error ? e.message : "") ||
          "Không thể tải chi tiết đơn hàng.",
      );
    } finally {
      setLoading(false);
    }
  }, [id, seller]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  const mockOrderMatch = MOCK_MODE
    ? state.orders.find(
        (o) =>
          o.id === id &&
          (seller ? o.seller === user?.id : o.buyer === user?.id),
      ) ?? null
    : null;

  const order = MOCK_MODE
    ? mockOrderMatch
      ? mapLabOrderToDto(mockOrderMatch)
      : null
    : realOrder;
  const returns = MOCK_MODE
    ? mockOrderMatch
      ? mapLabOrderReturnToDtos(mockOrderMatch)
      : []
    : realReturns;

  const handleRequestReturn = async () => {
    if (!order) return;
    if (returnDescription.trim().length < 10) {
      setError("Vui lòng mô tả chi tiết tình trạng sản phẩm tối thiểu 10 ký tự.");
      return;
    }
    setWorking(true);
    setError("");
    try {
      if (MOCK_MODE) {
        await run({
          type: "returnRequest",
          order: order.id,
          reason: returnReasonType,
          description: returnDescription.trim(),
          evidence: returnEvidenceUrl.trim(),
        });
      } else {
        await orderApi.createReturnRequest(order.id, {
          reason: returnReasonType,
          description: returnDescription.trim(),
          evidenceUrls: returnEvidenceUrl.trim() ? [returnEvidenceUrl.trim()] : [],
        });
      }
      notify("Đã gửi yêu cầu đổi trả tới bộ phận CSKH!");
      setReturnModal(false);
      setReturnDescription("");
      setReturnEvidenceUrl("");
      await loadOrder();
    } catch (e) {
      setError(
        (e instanceof Error ? e.message : "") ||
          "Không thể gửi yêu cầu đổi trả.",
      );
    } finally {
      setWorking(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!order) return;
    if (cancelReason.trim().length < 5) {
      setError("Vui lòng nhập lý do hủy đơn tối thiểu 5 ký tự.");
      return;
    }
    setWorking(true);
    setError("");
    try {
      if (MOCK_MODE) {
        await run({
          type: "cancelRequest",
          order: order.id,
          reason: cancelReason.trim(),
        });
      } else {
        await orderApi.cancelBuyerOrder(order.id, cancelReason.trim());
      }
      notify("Đã gửi yêu cầu hủy cho người bán.");
      setShowCancelBox(false);
      setCancelReason("");
      await loadOrder();
    } catch (e) {
      setError(
        (e instanceof Error ? e.message : "") ||
          "Không thể hủy đơn hàng này.",
      );
    } finally {
      setWorking(false);
    }
  };

  async function openPayment() {
    if (!order || working) return;
    setWorking(true);
    setPaymentError("");
    try {
      await redirectToVnpay(order.id);
    } catch (err) {
      setPaymentError(
        err instanceof Error ? err.message : "Không mở được VNPAY Sandbox.",
      );
      setWorking(false);
    }
  }

  const backHref = seller ? "/seller?tab=orders" : "/orders";

  if (loading) {
    return (
      <main className="washi-page">
        <div className="washi-state-panel" role="status">
          <p className="washi-body" style={{ margin: 0 }}>
            Đang tải chi tiết đơn hàng…
          </p>
        </div>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="washi-page">
        <div className="washi-state-panel">
          <span className="washi-micro-label">KHÔNG TÌM THẤY</span>
          <h1 className="washi-h2" style={{ marginTop: 8 }}>
            Không tìm thấy đơn hàng
          </h1>
          <p className="washi-body" style={{ margin: "10px auto 20px", maxWidth: 480 }}>
            {error ||
              "Mã đơn hàng không tồn tại hoặc bạn không có quyền xem đơn hàng này."}
          </p>
          <div style={{ display: "flex", justifyContent: "center", gap: 10, flexWrap: "wrap" }}>
            <Link to={backHref} className="washi-btn washi-btn-primary washi-btn-md">
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Quay lại danh sách đơn hàng</span>
            </Link>
            {!MOCK_MODE && (
              <button
                type="button"
                className="washi-btn washi-btn-outline washi-btn-md"
                onClick={() => void loadOrder()}
              >
                <RefreshCw size={15} aria-hidden="true" />
                <span>Thử lại</span>
              </button>
            )}
          </div>
        </div>
      </main>
    );
  }

  const canCancel =
    !seller &&
    (order.status === "PAYMENT_PENDING" || order.status === "AWAITING_SELLER");
  const canRequestReturn = canRequestOrderReturn(
    order,
    returns,
    seller,
    returnsFailed,
  );
  const vnpayExpired =
    !order.reservationExpiresAt ||
    Date.parse(order.reservationExpiresAt) <= Date.now();

  const progressSteps = [
    {
      key: "CREATED",
      label: "1. Đặt hàng",
      active: true,
      time: new Date(order.createdAt).toLocaleString("vi-VN"),
    },
    {
      key: "CONFIRMED",
      label: "2. Xác nhận đơn",
      active: ["CONFIRMED", "SHIPPING", "DELIVERED", "COMPLETED"].includes(
        order.status,
      ),
      time: order.sellerConfirmedAt
        ? new Date(order.sellerConfirmedAt).toLocaleString("vi-VN")
        : undefined,
    },
    {
      key: "SHIPPING",
      label: "3. Đóng gói & GHN",
      active:
        ["SHIPPING", "DELIVERED", "COMPLETED"].includes(order.status) ||
        order.shippingStatus !== "NONE",
      time: order.handedOverAt
        ? new Date(order.handedOverAt).toLocaleString("vi-VN")
        : undefined,
    },
    {
      key: "DELIVERED",
      label: "4. Đã giao hàng",
      active: ["DELIVERED", "COMPLETED"].includes(order.status),
      time: order.deliveredAt
        ? new Date(order.deliveredAt).toLocaleString("vi-VN")
        : undefined,
    },
    {
      key: "COMPLETED",
      label: "5. Hoàn tất",
      active: order.status === "COMPLETED",
      time: undefined,
    },
  ];

  return (
    <>
      <div className="washi-breadcrumb-strip">
        <div className="washi-breadcrumb-inner">
          <nav className="washi-breadcrumbs" aria-label="Đường dẫn">
            <Link
              to={backHref}
              style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
            >
              <ArrowLeft size={12} aria-hidden="true" />
              <span>QUAY LẠI DANH SÁCH ĐƠN HÀNG</span>
            </Link>
            <span className="washi-breadcrumbs-sep" aria-hidden="true">/</span>
            <span className="washi-breadcrumbs-current">{order.orderCode}</span>
          </nav>
          {seller ? (
            <span className="washi-badge washi-badge-info">Chế độ xem Người bán</span>
          ) : null}
        </div>
      </div>

      <main className="washi-page">
        {/* Reconciliation banner (only when reservation expired + payment pending) */}
        {order.reservationStatus === "EXPIRED" &&
          order.paymentStatus === "PENDING" && (
            <section className="washi-order-alert-banner" role="status">
              <div>
                <h2>Đang đối soát thanh toán</h2>
                <p>
                  Thời hạn giữ hàng đã hết. Torii đang xác minh giao dịch với VNPAY.
                </p>
              </div>
              <button
                type="button"
                className="washi-btn washi-btn-primary washi-btn-sm"
                onClick={() => void loadOrder()}
                disabled={working}
              >
                <RefreshCw size={14} aria-hidden="true" />
                <span>Cập nhật trạng thái</span>
              </button>
            </section>
          )}

        {/* VNPay pending payment retry banner (Buyer only) */}
        {!seller &&
          order.paymentMethod === "VNPAY" &&
          order.status === "PAYMENT_PENDING" && (
            <section className="washi-order-alert-banner">
              <div>
                <h2>Thanh toán VNPAY Sandbox</h2>
                <p>
                  Trạng thái được cập nhật sau khi Torii nhận xác nhận từ VNPAY.
                </p>
                {paymentError && (
                  <p role="alert" style={{ color: "var(--washi-vermilion)", marginTop: 6, fontWeight: 600 }}>
                    {paymentError}
                  </p>
                )}
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="washi-btn washi-btn-primary washi-btn-sm"
                  onClick={openPayment}
                  disabled={working || vnpayExpired}
                >
                  <span>Mở VNPAY Sandbox</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="washi-btn washi-btn-outline washi-btn-sm"
                  onClick={() => void loadOrder()}
                  disabled={working}
                >
                  <RefreshCw size={14} aria-hidden="true" />
                  <span>Cập nhật trạng thái</span>
                </button>
              </div>
            </section>
          )}

        {/* Order Status Ribbon Header */}
        <header className="washi-order-ribbon">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
              <Badge value={order.orderType} />
              <span className="washi-micro-label">
                Đặt lúc {new Date(order.createdAt).toLocaleString("vi-VN")}
              </span>
            </div>
            <h1 className="washi-h1">Đơn hàng {order.orderCode}</h1>
          </div>
          <div className="washi-order-badges">
            <Badge value={order.status} />
            <StatusBadge visual={mapPaymentLifecycleState(undefined, order)} />
            <StatusBadge visual={mapOrderShipping(order)} />
          </div>
        </header>

        {error && (
          <div className="washi-checkout-error" role="alert" style={{ marginBottom: 18 }}>
            {error}
          </div>
        )}

        {/* Order Processing Progress */}
        <section className="washi-order-progress-card" aria-labelledby="order-progress-title">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
            <h2 id="order-progress-title" className="washi-h3">
              Tiến trình xử lý đơn hàng
            </h2>
            {order.trackingNumber ? (
              <span className="washi-order-tracking-chip">
                <Truck size={12} aria-hidden="true" />
                <span>
                  {shippingCarrierLabel(order.carrierCode)}: {order.trackingNumber}
                </span>
              </span>
            ) : null}
          </div>

          {order.status === "CANCELLED" ? (
            <div className="washi-checkout-error" style={{ marginTop: 12 }}>
              Đơn hàng đã bị hủy
              {order.cancelReason ? ` · Lý do: ${order.cancelReason}` : "."}
            </div>
          ) : (
            <div className="washi-progress-steps">
              {progressSteps.map((step) => (
                <div
                  key={step.key}
                  className={`washi-progress-step${step.active ? " is-active" : ""}`}
                >
                  <span className="washi-progress-step-label">{step.label}</span>
                  {step.time ? (
                    <span className="washi-progress-step-time">{step.time}</span>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Main 12-Col Detail Grid */}
        <div className="washi-order-detail-grid">
          <div className="washi-order-detail-main">
            {/* Order Items */}
            <section className="washi-order-section-card" aria-labelledby="order-items-title">
              <div className="washi-order-section-head">
                <h2 id="order-items-title" style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <Package size={16} aria-hidden="true" />
                  <span>Danh sách sản phẩm ({order.items?.length ?? 0})</span>
                </h2>
              </div>
              <div className="washi-order-section-body">
                {(order.items || []).map((it) => (
                  <div key={it.id} className="washi-order-item-row">
                    <div className="washi-order-item-left">
                      {it.imageUrl ? (
                        <div className="washi-order-thumb">
                          <ProductImage src={it.imageUrl} alt={it.productName} />
                        </div>
                      ) : null}
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ color: "var(--washi-ink)", display: "block", fontSize: 14.5, overflowWrap: "anywhere" }}>
                          {it.productName}
                        </strong>
                        <span className="washi-body-sm washi-tabular">
                          Số lượng: {it.quantity} · Đơn giá: {money(it.unitPrice)}
                        </span>
                      </div>
                    </div>
                    <strong className="washi-mono" style={{ color: "var(--washi-ink)", fontSize: 14.5 }}>
                      {money(it.totalPrice)}
                    </strong>
                  </div>
                ))}
              </div>
            </section>

            {/* Delivery & Tracking */}
            <section className="washi-order-section-card" aria-labelledby="order-delivery-title">
              <div className="washi-order-section-head">
                <h2 id="order-delivery-title" style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <MapPin size={16} aria-hidden="true" />
                  <span>Thông tin giao nhận hàng</span>
                </h2>
                <StatusBadge visual={mapOrderShipping(order)} />
              </div>
              <div className="washi-order-section-body">
                <div className="washi-vnpay-detail-row">
                  <span className="washi-vnpay-detail-label">Người nhận</span>
                  <strong className="washi-vnpay-detail-value" style={{ fontFamily: "var(--font-washi-sans)" }}>
                    {order.recipientName} ({order.recipientPhone})
                  </strong>
                </div>
                <div className="washi-vnpay-detail-row">
                  <span className="washi-vnpay-detail-label">Địa chỉ giao hàng</span>
                  <span style={{ color: "var(--washi-ink)", textAlign: "right", overflowWrap: "anywhere", maxWidth: 460 }}>
                    {order.shippingAddress}
                  </span>
                </div>
                <div className="washi-vnpay-detail-row">
                  <span className="washi-vnpay-detail-label">Mã vận đơn</span>
                  {order.trackingNumber ? (
                    <span className="washi-order-tracking-chip">
                      <Truck size={12} aria-hidden="true" />
                      <span>
                        {order.trackingNumber} ({shippingCarrierLabel(order.carrierCode)})
                      </span>
                    </span>
                  ) : (
                    <span className="washi-body-sm">Chưa có mã vận đơn</span>
                  )}
                </div>
              </div>
            </section>

            {/* Returns Load Failure */}
            {returnsFailed && (
              <div className="washi-cart-alert" role="alert">
                <span>Không thể tải yêu cầu đổi trả của đơn hàng này.</span>
                <button
                  type="button"
                  className="washi-btn washi-btn-outline washi-btn-sm"
                  onClick={() => void loadOrder()}
                >
                  <RefreshCw size={13} aria-hidden="true" /> Thử lại
                </button>
              </div>
            )}

            {/* Existing Returns */}
            {returns.length > 0 && (
              <section className="washi-order-section-card" aria-labelledby="order-returns-title">
                <div className="washi-order-section-head">
                  <h2 id="order-returns-title">Yêu cầu đổi trả liên quan</h2>
                </div>
                <div className="washi-order-section-body">
                  {returns.map((r) => (
                    <div key={r.id} className="washi-return-card">
                      <div style={{ minWidth: 0, flex: "1 1 200px" }}>
                        <strong style={{ color: "var(--washi-ink)", display: "block" }}>
                          {text(r.reason)}
                        </strong>
                        <p className="washi-body-sm" style={{ margin: "4px 0 0", color: "var(--washi-ink)" }}>
                          {r.description}
                        </p>
                        <p className="washi-body-sm" style={{ margin: "4px 0 0", color: "var(--washi-ink-secondary)" }}>
                          Đơn vị tiếp nhận hàng hoàn: <strong>{formatReturnRecipient(r.recipientType)}</strong>
                        </p>
                        {r.staffNotes && (
                          <p className="washi-body-sm" style={{ margin: "6px 0 0" }}>
                            CSKH phản hồi: {r.staffNotes}
                          </p>
                        )}
                      </div>
                      <StatusBadge visual={mapReturnLifecycleStatus(r.status, r.recipientType)} />
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Right Column: Payment Summary & Eligible Actions */}
          <aside className="washi-order-section-card washi-order-detail-aside" aria-label="Thanh toán và hành động đơn hàng">
            <div className="washi-order-section-head">
              <h2>Thanh toán &amp; Hành động</h2>
            </div>
            <div className="washi-order-section-body">
              <div className="washi-vnpay-detail-row">
                <span className="washi-vnpay-detail-label">Đơn hàng</span>
                <Badge value={order.status} />
              </div>
              <div className="washi-vnpay-detail-row">
                <span className="washi-vnpay-detail-label">Thanh toán</span>
                <StatusBadge visual={mapPaymentLifecycleState(undefined, order)} />
              </div>
              <div className="washi-vnpay-detail-row">
                <span className="washi-vnpay-detail-label">Vận chuyển</span>
                <StatusBadge visual={mapOrderShipping(order)} />
              </div>
              <div className="washi-vnpay-detail-row">
                <span className="washi-vnpay-detail-label">Phương thức</span>
                <strong style={{ color: "var(--washi-ink)" }}>{text(order.paymentMethod)}</strong>
              </div>
              {typeof order.subtotal === "number" && order.subtotal > 0 && (
                <div className="washi-vnpay-detail-row">
                  <span className="washi-vnpay-detail-label">Tạm tính</span>
                  <span className="washi-mono" style={{ color: "var(--washi-ink)" }}>
                    {money(order.subtotal)}
                  </span>
                </div>
              )}
              <div className="washi-vnpay-detail-row">
                <span className="washi-vnpay-detail-label">Phí vận chuyển</span>
                <span className="washi-mono" style={{ color: "var(--washi-ink)" }}>
                  {order.toDistrictId != null || order.shippingFee > 0
                    ? money(order.shippingFee)
                    : "Chưa ghi nhận"}
                </span>
              </div>
              {typeof order.depositCredit === "number" && order.depositCredit > 0 && (
                <div className="washi-vnpay-detail-row">
                  <span className="washi-vnpay-detail-label">Khấu trừ cọc</span>
                  <span className="washi-mono" style={{ color: "var(--washi-emerald)" }}>
                    −{money(order.depositCredit)}
                  </span>
                </div>
              )}

              <div className="washi-cart-summary-total">
                <span className="washi-cart-summary-total-label">Tổng tiền</span>
                <strong className="washi-cart-summary-total-value">
                  {money(order.amountDue ?? order.totalAmount)}
                </strong>
              </div>

              {canRequestReturn && (
                <button
                  type="button"
                  className="washi-btn washi-btn-danger washi-btn-md"
                  style={{ width: "100%" }}
                  onClick={() => setReturnModal(true)}
                >
                  <ShieldAlert size={16} aria-hidden="true" />
                  <span>Yêu cầu trả hàng / hoàn tiền (7 ngày)</span>
                </button>
              )}

              {canCancel && (
                <>
                  <button
                    type="button"
                    className="washi-btn washi-btn-outline washi-btn-md"
                    style={{ width: "100%" }}
                    onClick={() => setShowCancelBox(!showCancelBox)}
                  >
                    Hủy đơn hàng
                  </button>
                  {showCancelBox && (
                    <div className="washi-cancel-box">
                      <label className="washi-label" htmlFor="cancel-order-reason">
                        Lý do hủy đơn (tối thiểu 5 ký tự)
                      </label>
                      <input
                        id="cancel-order-reason"
                        type="text"
                        placeholder="Nhập lý do hủy đơn..."
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                      />
                      <button
                        type="button"
                        className="washi-btn washi-btn-primary washi-btn-sm"
                        style={{ width: "100%" }}
                        disabled={working}
                        onClick={() => void handleCancelOrder()}
                      >
                        Xác nhận hủy đơn
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </aside>
        </div>

        {/* Return Modal */}
        {returnModal && (
          <Modal
            title={`Yêu cầu đổi trả · ${order.orderCode}`}
            onClose={() => setReturnModal(false)}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <p className="washi-body-sm" style={{ margin: 0 }}>
                Trong vòng 7 ngày kể từ khi giao hàng thành công, người mua có quyền yêu cầu trả hàng nếu sản phẩm hư hại hoặc sai lệch so với mô tả.
              </p>

              <div className="washi-field">
                <label className="washi-label" htmlFor="return-reason-select">
                  Nhóm lý do đổi trả *
                </label>
                <select
                  id="return-reason-select"
                  className="washi-select"
                  value={returnReasonType}
                  onChange={(e) => setReturnReasonType(e.target.value as ReturnReason)}
                >
                  <option value="DEFECTIVE">Sản phẩm lỗi kỹ thuật / Hư hỏng</option>
                  <option value="MISDESCRIPTION">Sai khác so với mô tả thẩm định</option>
                  <option value="TRANSIT_DAMAGE">Hư hại trong quá trình vận chuyển</option>
                  <option value="MISSING_ACCESSORIES">Thiếu phụ kiện / giấy tờ cam kết</option>
                </select>
              </div>

              <div className="washi-field">
                <label className="washi-label" htmlFor="return-description-input">
                  Mô tả chi tiết tình trạng (tối thiểu 10 ký tự) *
                </label>
                <textarea
                  id="return-description-input"
                  className="washi-textarea"
                  rows={4}
                  required
                  value={returnDescription}
                  onChange={(e) => setReturnDescription(e.target.value)}
                  placeholder="Mô tả chi tiết vấn đề thực tế khi mở hộp..."
                />
              </div>

              <div className="washi-field">
                <label className="washi-label" htmlFor="return-evidence-input">
                  URL ảnh / video bằng chứng (nếu có)
                </label>
                <input
                  id="return-evidence-input"
                  className="washi-input"
                  type="url"
                  value={returnEvidenceUrl}
                  onChange={(e) => setReturnEvidenceUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  type="button"
                  className="washi-btn washi-btn-outline washi-btn-sm"
                  onClick={() => setReturnModal(false)}
                >
                  Hủy
                </button>
                <button
                  type="button"
                  className="washi-btn washi-btn-primary washi-btn-sm"
                  disabled={working || returnDescription.trim().length < 10}
                  onClick={() => void handleRequestReturn()}
                >
                  Gửi yêu cầu đổi trả
                </button>
              </div>
            </div>
          </Modal>
        )}
      </main>
    </>
  );
}

export default OrderDetailPage;
