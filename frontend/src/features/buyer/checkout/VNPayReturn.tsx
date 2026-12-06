import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Badge, money } from "../../../lab/ui";
import { StatusBadge } from "../../../shared/ui";
import { mapPaymentLifecycleState } from "../../../shared/presentation/statusMapper";
import { orderApi, type OrderResponseDTO, type VNPayReturnVerifyDTO } from "../../../services/api/orderApi";

export function VNPayReturn() {
  const [searchParams] = useSearchParams();
  let savedOrderId: string | null = null;
  try { savedOrderId = sessionStorage.getItem("torii.vnpay.order"); } catch { /* session storage can be disabled */ }
  const hasGatewayParams = Boolean(searchParams.get("vnp_TxnRef") && searchParams.get("vnp_SecureHash"));

  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState<VNPayReturnVerifyDTO | null>(null);
  const [fallbackOrder, setFallbackOrder] = useState<OrderResponseDTO | null>(null);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [pollFailed, setPollFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const run = async () => {
      setLoading(true);
      setVerified(null);
      setFallbackOrder(null);
      setError("");
      setPollFailed(false);
      try {
        if (hasGatewayParams) {
          const payload: Record<string, string> = {};
          searchParams.forEach((value, key) => {
            payload[key] = value;
          });
          const res = await orderApi.verifyVNPayReturn(payload);
          if (active && res.data) {
            setVerified(res.data);
          }
        } else if (savedOrderId) {
          const res = await orderApi.getBuyerOrderById(savedOrderId);
          if (active && res.data) {
            setFallbackOrder(res.data);
          }
        }
      } catch (e) {
        if (active) {
          setError((e instanceof Error ? e.message : "") || "Không thể xác minh kết quả giao dịch từ VNPAY.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [hasGatewayParams, savedOrderId, searchParams, refresh]);

  const pendingOrderId = verified?.lifecycleState === "PAYMENT_PENDING" ? verified.orderId : undefined;
  useEffect(() => {
    if (!pendingOrderId) return;
    let active = true;
    let timer: number;
    let remaining = 10;
    async function check() {
      try {
        const { data } = await orderApi.getBuyerOrderById(pendingOrderId!);
        if (!active) return;
        if (data) {
          setFallbackOrder(data);
          if (data.paymentStatus === "PAID" || data.paymentStatus === "FAILED" || data.status === "CANCELLED"
              || data.reservationStatus === "EXPIRED") return;
        }
        if (--remaining > 0) timer = window.setTimeout(check, 4000);
      } catch {
        if (active) setPollFailed(true);
      }
    }
    timer = window.setTimeout(check, 4000);
    return () => { active = false; window.clearTimeout(timer); };
  }, [pendingOrderId]);

  const orderId = verified?.orderId || fallbackOrder?.id || savedOrderId;
  const paymentStatus = fallbackOrder?.paymentStatus ?? verified?.paymentStatus;
  const orderStatus = fallbackOrder?.status ?? verified?.orderStatus;
  const reservationStatus = fallbackOrder?.reservationStatus ?? verified?.reservationStatus;
  const lifecycleState = paymentStatus === "PAID" ? "PAYMENT_SUCCESS"
    : paymentStatus === "FAILED" || orderStatus === "CANCELLED" ? "PAYMENT_FAILED"
    : reservationStatus === "EXPIRED" && paymentStatus === "PENDING" ? "RECONCILIATION_REQUIRED"
    : verified?.lifecycleState;
  const lifecycleVisual = mapPaymentLifecycleState(lifecycleState, {
    paymentStatus,
    status: orderStatus,
    reservationStatus,
  });

  let heading = "Kết quả thanh toán VNPAY";
  let summary = "Torii đang đối chiếu trạng thái giao dịch thực tế với máy chủ.";

  if (!loading && error) {
    heading = "Chưa xác minh được kết quả VNPAY";
    summary = error;
  } else if (!loading && verified) {
    if (lifecycleState === "RECONCILIATION_REQUIRED" || verified.reviewRequired) {
      heading = "Giao dịch đang chờ Tài chính đối soát";
      summary = "Torii đang chờ bộ phận Tài chính kiểm tra giao dịch.";
    } else if (lifecycleState === "PAYMENT_SUCCESS") {
      heading = "Thanh toán VNPAY thành công";
      summary = "Máy chủ Torii đã xác nhận thanh toán cho đơn hàng.";
    } else if (lifecycleState === "PAYMENT_FAILED" || verified.gatewayTransactionStatus === "02" || verified.paymentStatus === "FAILED") {
      heading = "Giao dịch VNPAY không thành công";
      summary = verified.lifecycleState === "PAYMENT_FAILED" ? verified.message : "Đơn hàng đã hết hiệu lực hoặc giao dịch đã thất bại.";
    } else if (lifecycleState === "PAYMENT_UNKNOWN") {
      heading = "Chưa xác định trạng thái giao dịch VNPAY";
      summary = verified.message;
    } else if (lifecycleState === "PAYMENT_CREATED") {
      heading = "Phiên thanh toán VNPAY đã khởi tạo";
      summary = verified.message;
    } else {
      heading = "Giao dịch đang chờ xác nhận từ VNPAY";
      summary = verified.message;
    }
  } else if (!loading && !hasGatewayParams) {
    heading = "Kiểm tra trạng thái thanh toán đơn hàng";
    summary = fallbackOrder
      ? "Chưa có tham số phản hồi từ cổng VNPAY. Trạng thái đơn hàng chỉ được chốt khi hệ thống nhận xác nhận hợp lệ từ VNPAY."
      : "Không tìm thấy thông tin giao dịch VNPAY gần nhất trên trình duyệt.";
  }

  const statusTone: "success" | "warning" | "danger" | "neutral" = loading
    ? "neutral"
    : error || lifecycleState === "PAYMENT_FAILED" || verified?.gatewayTransactionStatus === "02" || verified?.paymentStatus === "FAILED"
      ? "danger"
      : lifecycleState === "PAYMENT_SUCCESS"
        ? "success"
        : lifecycleState === "RECONCILIATION_REQUIRED" || verified?.reviewRequired || lifecycleState === "PAYMENT_PENDING" || lifecycleState === "PAYMENT_UNKNOWN" || lifecycleState === "PAYMENT_CREATED"
          ? "warning"
          : "neutral";

  const statusIcon = loading ? (
    <Loader2 size={26} aria-hidden="true" style={{ animation: "spin 1s linear infinite" }} />
  ) : statusTone === "success" ? (
    <CheckCircle2 size={26} aria-hidden="true" />
  ) : statusTone === "danger" ? (
    <XCircle size={26} aria-hidden="true" />
  ) : lifecycleState === "RECONCILIATION_REQUIRED" || verified?.reviewRequired || lifecycleState === "PAYMENT_UNKNOWN" ? (
    <ShieldAlert size={26} aria-hidden="true" />
  ) : (
    <Clock3 size={26} aria-hidden="true" />
  );

  return (
    <main className="washi-vnpay-page">
      <section className="washi-vnpay-card" aria-live="polite">
        <div className={`washi-vnpay-accent-bar tone-${statusTone}`} aria-hidden="true" />

        <div className="washi-vnpay-hero">
          <div className="washi-vnpay-emblem">
            <div className={`washi-vnpay-emblem-inner tone-${statusTone}`}>
              {statusIcon}
            </div>
          </div>

          <span className="washi-micro-label">CỔNG THANH TOÁN VNPAY · ĐỐI CHIẾU MÁY CHỦ</span>
          <h1 className="washi-vnpay-heading">{heading}</h1>

          {loading ? (
            <p className="washi-vnpay-summary" role="status">
              Đang kiểm tra chữ ký điện tử và đồng bộ trạng thái giao dịch...
            </p>
          ) : error ? (
            <div className="washi-checkout-error" role="alert" style={{ width: "100%", textAlign: "left" }}>
              {summary}
            </div>
          ) : (
            <p className="washi-vnpay-summary">{summary}</p>
          )}
        </div>

        {(orderId || paymentStatus || orderStatus) && !loading && (
          <div className="washi-vnpay-details">
            {orderId && (
              <div className="washi-vnpay-detail-row">
                <span className="washi-vnpay-detail-label">Mã đơn hàng</span>
                <strong className="washi-vnpay-detail-value">
                  {verified?.orderCode || fallbackOrder?.orderCode || orderId}
                </strong>
              </div>
            )}
            {verified?.attemptId && (
              <div className="washi-vnpay-detail-row">
                <span className="washi-vnpay-detail-label">Mã tham chiếu giao dịch</span>
                <strong className="washi-vnpay-detail-value">{verified.attemptId}</strong>
              </div>
            )}
            {typeof fallbackOrder?.totalAmount === "number" && (
              <div className="washi-vnpay-detail-row">
                <span className="washi-vnpay-detail-label">Giá trị đơn hàng</span>
                <strong className="washi-vnpay-detail-value" style={{ color: "var(--washi-vermilion-hover)" }}>
                  {money(fallbackOrder.totalAmount)}
                </strong>
              </div>
            )}
            {(paymentStatus || lifecycleState) && (
              <div className="washi-vnpay-detail-row">
                <span className="washi-vnpay-detail-label">Trạng thái thanh toán</span>
                <StatusBadge visual={lifecycleVisual} />
              </div>
            )}
            {orderStatus && (
              <div className="washi-vnpay-detail-row">
                <span className="washi-vnpay-detail-label">Trạng thái đơn hàng</span>
                <Badge value={orderStatus} />
              </div>
            )}
          </div>
        )}

        <div className="washi-vnpay-security-note">
          <ShieldCheck size={16} aria-hidden="true" style={{ color: "var(--washi-vermilion)", flexShrink: 0, marginTop: 2 }} />
          <span>
            Trạng thái thanh toán cuối cùng chỉ được xác nhận bởi máy chủ Torii sau khi kiểm tra chữ ký điện tử và phản hồi từ cổng VNPAY. Trình duyệt không tự chốt kết quả từ tham số URL.
          </span>
        </div>

        {pollFailed && (
          <div className="washi-checkout-notice" role="status">
            Mất kết nối khi cập nhật đơn. Bạn có thể bấm “Kiểm tra lại” để đồng bộ trạng thái mới nhất.
          </div>
        )}

        <div className="washi-vnpay-actions">
          {!loading && (error || lifecycleState === "PAYMENT_PENDING" || !hasGatewayParams) && (orderId || hasGatewayParams) && (
            <button
              className="washi-btn washi-btn-outline washi-btn-md"
              type="button"
              onClick={() => setRefresh((count) => count + 1)}
            >
              <RefreshCw size={15} aria-hidden="true" />
              <span>Kiểm tra lại</span>
            </button>
          )}
          <Link
            className="washi-btn washi-btn-primary washi-btn-md"
            to={orderId ? `/orders/${encodeURIComponent(orderId)}` : "/orders"}
          >
            <span>{orderId ? "Xem chi tiết đơn hàng" : "Danh sách đơn hàng"}</span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
          <Link className="washi-btn washi-btn-ghost washi-btn-md" to="/products">
            Tiếp tục mua sắm
          </Link>
        </div>
      </section>
    </main>
  );
}
