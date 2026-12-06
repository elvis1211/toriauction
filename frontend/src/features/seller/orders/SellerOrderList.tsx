import { StatusBadge } from "../../../shared/ui";
import { Link } from "react-router-dom";
import {
  mapOrderShipping,
  mapReturnLifecycleStatus,
  shippingCarrierLabel,
} from "../../../shared/presentation/statusMapper";
import { useEffect, useState } from "react";
import type { Order } from "../../../lab/domain";
import type {
  OrderResponseDTO,
  ProviderStatusDTO,
  ReturnResponseDTO,
} from "../../../services/api/orderApi";
import { orderApi } from "../../../services/api/orderApi";
import { MOCK_MODE } from "../../../lab/services/labService";
import { Badge, money, date } from "../../../lab/ui";
import { useLab } from "../../../lab/store";
import { WashiButton } from "../../../shared/ui/WashiPrimitives";

interface SellerOrderListProps {
  orders: Order[];
  realOrders?: OrderResponseDTO[];
  filter?: string;
  onFilterChange?: (val: string) => void;
  onReload?: () => Promise<void> | void;
  busy?: boolean;
}

export function SellerOrderList({
  orders,
  realOrders,
  filter: controlledFilter,
  onFilterChange,
  onReload,
  busy,
}: SellerOrderListProps) {
  const { run, notify } = useLab();
  const [localFilter, setLocalFilter] = useState<string>("ALL");
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [err, setErr] = useState("");

  const [returns, setReturns] = useState<ReturnResponseDTO[]>([]);
  const [returnError, setReturnError] = useState(false);
  const [returnReload, setReturnReload] = useState(0);
  const [providerStatus, setProviderStatus] =
    useState<ProviderStatusDTO | null>(null);

  useEffect(() => {
    if (MOCK_MODE) return;
    let active = true;
    orderApi
      .getSellerReturns()
      .then(({ data }) => {
        if (active) {
          setReturns(data ?? []);
          setReturnError(false);
        }
      })
      .catch(() => {
        if (active) setReturnError(true);
      });
    orderApi
      .getProviderStatus()
      .then(({ data }) => {
        if (active && data) setProviderStatus(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [returnReload]);

  async function receiveReturn(id: string) {
    setWorkingId(id);
    setErr("");
    try {
      const { data } = await orderApi.confirmSellerReturnReceipt(id);
      setReturns((previous) =>
        previous.map((record) => (record.id === id ? data : record)),
      );
      notify("Đã xác nhận nhận hàng trả.");
      await onReload?.();
    } catch (error) {
      setErr(
        error instanceof Error
          ? error.message
          : "Không thể xác nhận nhận hàng trả.",
      );
    } finally {
      setWorkingId(null);
    }
  }

  const filter = controlledFilter ?? localFilter;
  const setFilter = onFilterChange ?? setLocalFilter;

  if (!MOCK_MODE && realOrders) {
    const filtered = realOrders.filter((o) => {
      if (filter === "ALL") return true;
      if (filter === "AWAITING") return o.status === "AWAITING_SELLER";
      if (filter === "PROCESSING") return o.status === "CONFIRMED";
      if (filter === "SHIPPED")
        return (
          o.status === "SHIPPING" ||
          o.shippingStatus === "IN_TRANSIT" ||
          o.shippingStatus === "LABEL_CREATED"
        );
      if (filter === "DELIVERED")
        return o.status === "DELIVERED" || o.status === "COMPLETED";
      if (filter === "CANCELLED") return o.status === "CANCELLED";
      return true;
    });

    const handleConfirm = async (id: string, orderCode: string) => {
      setWorkingId(id);
      setErr("");
      try {
        await orderApi.confirmSellerOrder(
          id,
          "Seller xác nhận sẵn sàng giao hàng",
        );
        notify(`Đã xác nhận đơn hàng ${orderCode}.`);
        await onReload?.();
      } catch (e) {
        setErr(
          (e instanceof Error ? e.message : "") ||
            "Không thể xác nhận đơn hàng.",
        );
      } finally {
        setWorkingId(null);
      }
    };

    const handleReject = async (id: string, orderCode: string) => {
      if (rejectReason.trim().length < 5) {
        setErr("Vui lòng nhập lý do từ chối tối thiểu 5 ký tự.");
        return;
      }
      setWorkingId(id);
      setErr("");
      try {
        await orderApi.rejectSellerOrder(id, rejectReason.trim());
        notify(`Đã từ chối đơn hàng ${orderCode}.`);
        setRejectingId(null);
        setRejectReason("");
        await onReload?.();
      } catch (e) {
        setErr(
          (e instanceof Error ? e.message : "") ||
            "Không thể từ chối đơn hàng.",
        );
      } finally {
        setWorkingId(null);
      }
    };

    const handleCreateShipment = async (id: string, orderCode: string) => {
      setWorkingId(id);
      setErr("");
      try {
        await orderApi.createSellerShipmentLabel(id);
        notify(`Đã tạo vận đơn GHN cho đơn ${orderCode}.`);
        await onReload?.();
      } catch (e) {
        setErr(
          (e instanceof Error ? e.message : "") ||
            "Không thể tạo vận đơn GHN.",
        );
      } finally {
        setWorkingId(null);
      }
    };

    const handleSyncShipment = async (id: string, orderCode: string) => {
      setWorkingId(id);
      setErr("");
      try {
        await orderApi.syncSellerShipment(id);
        notify(`Đã đồng bộ trạng thái GHN cho đơn ${orderCode}.`);
        await onReload?.();
      } catch (e) {
        setErr(
          (e instanceof Error ? e.message : "") ||
            "Không thể đồng bộ trạng thái GHN.",
        );
      } finally {
        setWorkingId(null);
      }
    };

    const handleProcessCancellation = async (
      id: string,
      orderCode: string,
      approve: boolean,
    ) => {
      setWorkingId(id);
      setErr("");
      try {
        await orderApi.processSellerCancellation(
          id,
          approve,
          approve
            ? "Người bán chấp thuận hủy đơn"
            : "Đơn hàng đã chuẩn bị bàn giao",
        );
        notify(
          approve
            ? `Đã chấp thuận hủy đơn ${orderCode}.`
            : `Đã từ chối yêu cầu hủy đơn ${orderCode}.`,
        );
        await onReload?.();
      } catch (e) {
        setErr(
          (e instanceof Error ? e.message : "") ||
            "Không thể xử lý yêu cầu hủy đơn.",
        );
      } finally {
        setWorkingId(null);
      }
    };

    const ghnReady = Boolean(providerStatus?.ghn?.configured);
    const ghnBannerText = ghnReady
      ? `GHN (${providerStatus?.ghn?.env === "production" ? "Production" : "Staging"}) đã sẵn sàng tạo vận đơn và đồng bộ hành trình.`
      : "Vận chuyển GHN chưa được kích hoạt trên môi trường này. Đơn đã xác nhận sẽ chờ cấu hình vận chuyển.";

    return (
      <div className="washi-seller-orders-wrap">
        {returns.length > 0 || returnError ? (
          <section className="washi-card">
            <h3 className="washi-h3" style={{ margin: "0 0 10px" }}>
              Hàng trả về người bán
            </h3>
            {returnError ? (
              <p role="alert" className="washi-checkout-error">
                Không thể tải hồ sơ trả hàng.{" "}
                <WashiButton
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setReturnReload((n) => n + 1)}
                >
                  Thử lại
                </WashiButton>
              </p>
            ) : null}
            {returns.map((record) => (
              <div
                key={record.id}
                style={{
                  paddingBlock: 12,
                  borderTop: "1px solid var(--washi-border-subtle)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 10,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <p className="washi-body" style={{ margin: 0 }}>
                    {record.description}
                  </p>
                  <StatusBadge visual={mapReturnLifecycleStatus(record.status, record.recipientType || "SELLER")} />
                </div>
                {record.status === "APPROVED" ? (
                  <WashiButton
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={workingId !== null}
                    onClick={() => void receiveReturn(record.id)}
                  >
                    Xác nhận đã nhận hàng trả
                  </WashiButton>
                ) : null}
              </div>
            ))}
          </section>
        ) : null}

        <div
          className={`washi-seller-ghn-banner ${ghnReady ? "is-ready" : "is-blocked"}`}
        >
          {ghnBannerText}
        </div>

        <div
          className="washi-seller-filter-bar"
          role="group"
          aria-label="Lọc đơn hàng Người bán"
        >
          {[
            ["ALL", "Tất cả đơn"],
            ["AWAITING", "Chờ xác nhận"],
            ["PROCESSING", "Đã xác nhận / Chờ vận đơn"],
            ["SHIPPED", "Đang vận chuyển"],
            ["DELIVERED", "Đã giao / Hoàn tất"],
            ["CANCELLED", "Đã hủy"],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`washi-seller-filter-btn ${filter === key ? "is-active" : ""}`}
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>

        {err ? (
          <div className="washi-checkout-error" role="alert">
            {err}
          </div>
        ) : null}

        {filtered.length === 0 ? (
          <div className="washi-card-warm" style={{ textAlign: "center" }}>
            <p className="washi-body-sm" style={{ margin: 0 }}>
              Không có đơn hàng nào trong mục này.
            </p>
          </div>
        ) : (
          <div className="washi-seller-orders-wrap">
            {filtered.map((o) => {
              const isBusy =
                workingId === o.id ||
                (o.trackingNumber && workingId === o.trackingNumber);
              return (
                <article key={o.id} className="washi-seller-order-card">
                  <div className="washi-seller-order-head">
                    <div>
                      <strong
                        className="washi-mono"
                        style={{ color: "var(--washi-ink)", fontSize: 14 }}
                      >
                        Đơn {o.orderCode}
                      </strong>
                      <span
                        className="washi-body-sm"
                        style={{ marginLeft: 10 }}
                      >
                        {new Date(o.createdAt).toLocaleString("vi-VN")}
                      </span>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        gap: 6,
                        flexWrap: "wrap",
                        minWidth: 0,
                      }}
                    >
                      <Badge value={o.orderType} />
                      <Badge value={o.status} />
                      <StatusBadge
                        className="order-list-shipping-badge"
                        visual={mapOrderShipping(o)}
                      />
                    </div>
                  </div>

                  {o.items && o.items.length > 0 ? (
                    <div className="washi-body-sm">
                      {o.items.map((it) => (
                        <div key={it.id}>
                          • {it.productName} × {it.quantity} —{" "}
                          <span className="washi-mono">
                            {money(it.totalPrice)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  <div className="washi-seller-order-footer">
                    <div style={{ minWidth: 0, flex: "1 1 240px" }}>
                      <p className="washi-body-sm" style={{ margin: 0 }}>
                        Người nhận: <strong>{o.recipientName}</strong> (
                        {o.recipientPhone}) · {o.shippingAddress}
                      </p>
                      <p
                        style={{
                          margin: "6px 0 0",
                          fontSize: 14,
                          fontWeight: 700,
                          color: "var(--washi-ink)",
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        <span className="washi-mono">
                          Tổng giá trị: {money(o.totalAmount)}
                        </span>
                        <span>· Thanh toán:</span>
                        <Badge value={o.paymentStatus} />
                        {o.trackingNumber ? (
                          <span className="washi-mono">
                            · Mã vận đơn: {o.trackingNumber} (
                            {shippingCarrierLabel(o.carrierCode)})
                          </span>
                        ) : null}
                        <Link
                          className="text-button"
                          to={"/orders/" + encodeURIComponent(o.id)}
                        >
                          Chi tiết đơn
                        </Link>
                      </p>
                    </div>

                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {o.status === "AWAITING_SELLER" ? (
                        <>
                          <WashiButton
                            type="button"
                            variant="primary"
                            size="sm"
                            disabled={Boolean(isBusy)}
                            onClick={() => void handleConfirm(o.id, o.orderCode)}
                          >
                            Xác nhận nhận đơn
                          </WashiButton>
                          <WashiButton
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={Boolean(isBusy)}
                            onClick={() =>
                              setRejectingId(rejectingId === o.id ? null : o.id)
                            }
                          >
                            Từ chối đơn
                          </WashiButton>
                        </>
                      ) : null}

                      {o.cancellationStatus === "PENDING" ? (
                        <>
                          <WashiButton
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={Boolean(isBusy)}
                            onClick={() =>
                              void handleProcessCancellation(
                                o.id,
                                o.orderCode,
                                true,
                              )
                            }
                          >
                            Chấp thuận hủy
                          </WashiButton>
                          <WashiButton
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={Boolean(isBusy)}
                            onClick={() =>
                              void handleProcessCancellation(
                                o.id,
                                o.orderCode,
                                false,
                              )
                            }
                          >
                            Từ chối hủy
                          </WashiButton>
                        </>
                      ) : null}

                      {o.status === "CONFIRMED" &&
                      o.shippingStatus === "NONE" ? (
                        o.orderType === "PREMIUM_AUCTION" ? (
                          <span className="washi-body-sm">
                            Đơn Premium do kho Torii (Operations) xuất vận đơn.
                          </span>
                        ) : (
                          <WashiButton
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={Boolean(isBusy) || !ghnReady}
                            title={
                              ghnReady
                                ? "Tạo mã vận đơn Giao Hàng Nhanh"
                                : ghnBannerText
                            }
                            onClick={() =>
                              void handleCreateShipment(o.id, o.orderCode)
                            }
                          >
                            {ghnReady ? "Tạo vận đơn GHN" : "GHN chưa kết nối"}
                          </WashiButton>
                        )
                      ) : null}

                      {o.trackingNumber && o.carrierCode === "GHN" ? (
                        <WashiButton
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={Boolean(isBusy) || !ghnReady}
                          onClick={() =>
                            void handleSyncShipment(o.id, o.orderCode)
                          }
                        >
                          Đồng bộ GHN
                        </WashiButton>
                      ) : null}
                    </div>
                  </div>

                  {o.cancellationStatus === "PENDING" && o.cancelReason ? (
                    <div className="washi-seller-ghn-banner is-blocked">
                      Người mua yêu cầu hủy trước bàn giao: {o.cancelReason}
                    </div>
                  ) : null}

                  {rejectingId === o.id ? (
                    <div className="washi-proposal-actions">
                      <input
                        type="text"
                        className="washi-proposal-feedback-input"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="Nhập lý do từ chối đơn (tối thiểu 5 ký tự)..."
                      />
                      <WashiButton
                        type="button"
                        variant="danger"
                        size="sm"
                        disabled={Boolean(isBusy)}
                        onClick={() => void handleReject(o.id, o.orderCode)}
                      >
                        Xác nhận từ chối
                      </WashiButton>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Fallback for Simulation / MOCK_MODE
  const filteredOrders = orders.filter((o) => {
    if (filter === "ALL") return true;
    if (filter === "AWAITING") return o.status === "AWAITING_SELLER";
    if (filter === "PROCESSING")
      return o.status === "CONFIRMED" || o.shipping === "LABEL_CREATED";
    if (filter === "SHIPPED") return o.shipping === "HANDED_OVER";
    if (filter === "DELIVERED") return o.shipping === "DELIVERED";
    return true;
  });

  return (
    <div className="washi-seller-orders-wrap">
      <div
        className="washi-seller-filter-bar"
        role="group"
        aria-label="Lọc đơn hàng mô phỏng"
      >
        {[
          ["ALL", "Tất cả đơn"],
          ["AWAITING", "Chờ xác nhận"],
          ["PROCESSING", "Đang đóng gói"],
          ["SHIPPED", "Đang vận chuyển"],
          ["DELIVERED", "Đã giao hàng"],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`washi-seller-filter-btn ${filter === key ? "is-active" : ""}`}
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {filteredOrders.length === 0 ? (
        <div className="washi-card-warm" style={{ textAlign: "center" }}>
          <p className="washi-body-sm" style={{ margin: 0 }}>
            Không có đơn hàng nào trong mục này.
          </p>
        </div>
      ) : (
        <div className="washi-seller-orders-wrap">
          {filteredOrders.map((o) => (
            <article key={o.id} className="washi-seller-order-card">
              <div className="washi-seller-order-head">
                <div>
                  <strong
                    className="washi-mono"
                    style={{ color: "var(--washi-ink)", fontSize: 14 }}
                  >
                    Mã đơn: #{o.id}
                  </strong>
                  <span className="washi-body-sm" style={{ marginLeft: 10 }}>
                    {date(o.created)}
                  </span>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <Badge value={o.status} />
                  <Badge value={o.shipping} />
                </div>
              </div>

              <div className="washi-seller-order-footer">
                <div>
                  <p className="washi-body-sm" style={{ margin: 0 }}>
                    Người mua: <strong>{o.buyer}</strong> · Giao tới:{" "}
                    {o.address || "Địa chỉ mặc định"}
                  </p>
                  <p
                    className="washi-mono"
                    style={{
                      margin: "4px 0 0",
                      fontSize: 14,
                      fontWeight: 700,
                      color: "var(--washi-ink)",
                    }}
                  >
                    Tổng tiền: {money(o.total)}
                  </p>
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {o.status === "AWAITING_SELLER" ? (
                    <WashiButton
                      type="button"
                      variant="primary"
                      size="sm"
                      disabled={busy}
                      onClick={async () => {
                        await run({ type: "confirm", order: o.id });
                        notify(`Đã xác nhận đơn #${o.id}!`);
                      }}
                    >
                      Xác nhận nhận đơn
                    </WashiButton>
                  ) : null}

                  {o.status === "CONFIRMED" &&
                  o.shipping === "LABEL_CREATED" ? (
                    <WashiButton
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={busy}
                      onClick={async () => {
                        await run({
                          type: "shipping",
                          order: o.id,
                          step: "HANDED_OVER",
                        });
                        notify(
                          `Đã bàn giao đơn #${o.id} cho bưu tá vận chuyển!`,
                        );
                      }}
                    >
                      Bàn giao vận chuyển
                    </WashiButton>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
