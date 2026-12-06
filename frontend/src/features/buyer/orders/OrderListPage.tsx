import { StatusBadge } from "../../../shared/ui";
import {
  mapOrderShipping,
  mapPaymentLifecycleState,
  shippingCarrierLabel,
} from "../../../shared/presentation/statusMapper";
import { useState, useEffect, useCallback, useMemo } from "react";
import { Link, Navigate } from "react-router-dom";
import { ArrowUpRight, RefreshCw, Search, Truck } from "lucide-react";
import { Empty, Badge, money, text } from "../../../lab/ui";
import { ProductImage } from "../../../components/common/ProductImage";
import { useLab, useUser } from "../../../lab/store";
import { MOCK_MODE } from "../../../lab/services/labService";
import { orderApi, type OrderResponseDTO } from "../../../services/api/orderApi";
import { mapLabOrderToDto } from "./mockOrderAdapter";

export function OrderListPage() {
  return useUser()?.role === "SELLER" ? (
    <Navigate to="/seller?tab=orders" replace />
  ) : (
    <BuyerOrders />
  );
}

const FILTER_TABS: readonly [string, string][] = [
  ["ALL", "Tất cả đơn"],
  ["PENDING", "Chờ thanh toán"],
  ["AWAITING_SELLER", "Chờ người bán"],
  ["CONFIRMED", "Đang giao"],
  ["DELIVERED", "Đã nhận hàng"],
  ["CANCELLED", "Đã hủy"],
];

function matchesStatusFilter(o: OrderResponseDTO, filter: string): boolean {
  if (filter === "ALL") return true;
  if (filter === "PENDING") return o.status === "PAYMENT_PENDING";
  if (filter === "AWAITING_SELLER") return o.status === "AWAITING_SELLER";
  if (filter === "CONFIRMED") return o.status === "CONFIRMED" || o.status === "SHIPPING";
  if (filter === "DELIVERED") return o.status === "DELIVERED" || o.status === "COMPLETED";
  if (filter === "CANCELLED") return o.status === "CANCELLED";
  return true;
}

function BuyerOrders() {
  const { state } = useLab();
  const user = useUser();
  const [filter, setFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [realOrders, setRealOrders] = useState<OrderResponseDTO[]>([]);
  const [loading, setLoading] = useState<boolean>(!MOCK_MODE);
  const [error, setError] = useState<string>("");

  const loadOrders = useCallback(async () => {
    if (MOCK_MODE) {
      setLoading(false);
      setError("");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await orderApi.getBuyerOrders();
      setRealOrders(Array.isArray(res) ? res : res?.data || []);
    } catch (e) {
      setError(
        (e instanceof Error ? e.message : "") ||
          "Không thể tải danh sách đơn hàng.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const orders = useMemo(() => {
    if (MOCK_MODE) {
      return state.orders
        .filter((o) => o.buyer === user?.id)
        .slice()
        .sort((a, b) => b.created - a.created)
        .map(mapLabOrderToDto);
    }
    return realOrders;
  }, [realOrders, state.orders, user?.id]);

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const [key] of FILTER_TABS) {
      counts[key] = orders.filter((o) => matchesStatusFilter(o, key)).length;
    }
    return counts;
  }, [orders]);

  const needle = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (!matchesStatusFilter(o, filter)) return false;
      if (!needle) return true;
      const inCode = (o.orderCode || o.id).toLowerCase().includes(needle);
      const inRecipient = (o.recipientName || "").toLowerCase().includes(needle);
      const inItems = (o.items || []).some((it) =>
        (it.productName || "").toLowerCase().includes(needle),
      );
      return inCode || inRecipient || inItems;
    });
  }, [orders, filter, needle]);

  return (
    <main className="washi-page">
      <header className="washi-orders-header">
        <div>
          <nav className="washi-breadcrumbs" aria-label="Đường dẫn">
            <Link to="/products">MARKETPLACE</Link>
            <span className="washi-breadcrumbs-sep" aria-hidden="true">/</span>
            <span className="washi-breadcrumbs-current">ĐƠN HÀNG CỦA TÔI</span>
          </nav>
          <div className="washi-market-title-row">
            <h1 className="washi-h1">Đơn hàng của bạn</h1>
            {!loading && !error && (
              <span className="washi-market-count-pill">
                {orders.length} đơn hàng
              </span>
            )}
          </div>
          <p className="washi-body" style={{ margin: "6px 0 0" }}>
            Theo dõi tiến độ xác nhận đơn, vận chuyển và chính sách đổi trả 7 ngày sau khi giao hàng.
          </p>
        </div>
      </header>

      <div className="washi-orders-toolbar">
        <div className="washi-orders-tabs" role="group" aria-label="Lọc theo trạng thái đơn hàng">
          {FILTER_TABS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              className="washi-orders-tab"
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
            >
              <span>{label}</span>
              <span className="washi-orders-tab-count">({tabCounts[key] ?? 0})</span>
            </button>
          ))}
        </div>

        <label className="washi-orders-search">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            aria-label="Tìm trong đơn hàng"
            placeholder="Tìm mã đơn, tên sản phẩm..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>

      {error && (
        <div className="washi-cart-alert" role="alert" style={{ marginBottom: 18 }}>
          <span>{error}</span>
          <button
            type="button"
            className="washi-btn washi-btn-outline washi-btn-sm"
            onClick={() => void loadOrders()}
          >
            <RefreshCw size={14} aria-hidden="true" /> Thử lại
          </button>
        </div>
      )}

      {loading ? (
        <div className="washi-state-panel" role="status">
          <p className="washi-body" style={{ margin: 0 }}>
            Đang tải danh sách đơn hàng…
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="washi-state-panel">
          <Empty
            title="Không có đơn hàng nào"
            description={
              needle || filter !== "ALL"
                ? "Không có đơn hàng khớp với bộ lọc hoặc từ khóa tìm kiếm hiện tại."
                : "Bạn chưa có đơn hàng nào. Khám phá ngay các sản phẩm đang mở bán trên Torii."
            }
            to="/products"
            label="Khám phá sản phẩm"
          />
        </div>
      ) : (
        <div className="washi-orders-stack">
          {filtered.map((o) => {
            const firstItem = o.items?.[0];
            const extraCount = Math.max(0, (o.items?.length ?? 0) - 1);
            const displayTotal = o.amountDue ?? o.totalAmount;

            return (
              <article key={o.id} className="washi-order-card">
                <div className="washi-order-card-head">
                  <div className="washi-order-card-meta">
                    <span className="washi-order-code">Đơn hàng {o.orderCode}</span>
                    <span className="washi-breadcrumbs-sep" aria-hidden="true">•</span>
                    <span className="washi-order-date">
                      {new Date(o.createdAt).toLocaleString("vi-VN")}
                    </span>
                    <span className="washi-breadcrumbs-sep" aria-hidden="true">•</span>
                    <span className="washi-order-date">
                      {text(o.paymentMethod)}
                    </span>
                  </div>
                  <div className="washi-order-badges">
                    <Badge value={o.orderType} />
                    <Badge value={o.status} />
                    <StatusBadge visual={mapPaymentLifecycleState(undefined, o)} />
                  </div>
                </div>

                <div className="washi-order-card-body">
                  <div className="washi-order-summary-col">
                    {firstItem?.imageUrl ? (
                      <div className="washi-order-thumb">
                        <ProductImage src={firstItem.imageUrl} alt={firstItem.productName} />
                      </div>
                    ) : null}
                    <div className="washi-order-info">
                      <h2 className="washi-order-item-title">
                        {firstItem
                          ? `${firstItem.productName}${firstItem.quantity > 1 ? ` × ${firstItem.quantity}` : ""}${extraCount > 0 ? ` (+${extraCount} sản phẩm khác)` : ""}`
                          : `Đơn hàng ${o.orderCode}`}
                      </h2>
                      <span className="washi-order-subline">
                        Người nhận: <strong>{o.recipientName}</strong>
                      </span>
                      <div className="washi-order-logistics-row">
                        <StatusBadge
                          className="order-list-shipping-badge"
                          visual={mapOrderShipping(o)}
                        />
                        {o.trackingNumber ? (
                          <span className="washi-order-tracking-chip">
                            <Truck size={12} aria-hidden="true" />
                            <span>
                              {o.carrierCode === "MOCK_GHN" || o.carrierCode === "DEMO_HISTORICAL"
                                ? `Mã vận đơn mô phỏng: ${o.trackingNumber}`
                                : `${shippingCarrierLabel(o.carrierCode)}: ${o.trackingNumber}`}
                            </span>
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="washi-order-action-col">
                    <div className="washi-order-total-block">
                      <span className="washi-micro-label">TỔNG THANH TOÁN</span>
                      <strong className="washi-order-total-amount">
                        {money(displayTotal)}
                      </strong>
                    </div>
                    <Link
                      to={`/orders/${o.id}`}
                      className="washi-btn washi-btn-outline washi-btn-sm"
                    >
                      <span>Chi tiết đơn</span>
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}

export default OrderListPage;
