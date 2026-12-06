import { useState } from "react";
import type { Order, State } from "../../../lab/domain";
import { resolveOrderCode, type PayoutResponseDTO } from "../../../services/api/orderApi";
import { MOCK_MODE } from "../../../lab/services/labService";
import { sellerRevenueMetrics } from "../../../lab/domain";
import { Badge, money, date, text } from "../../../lab/ui";
import { WashiButton } from "../../../shared/ui/WashiPrimitives";
import { payoutBucket, sumPaidPayouts } from "./payoutSummary";

interface SellerFinanceOverviewProps {
  state: State;
  sellerId: string;
  orders: Order[];
  now: number;
  payouts?: PayoutResponseDTO[];
  walletBalance?: number;
}

export function SellerFinanceOverview({
  state,
  sellerId,
  orders,
  payouts,
  walletBalance,
}: SellerFinanceOverviewProps) {
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  if (!MOCK_MODE) {
    if (!payouts) {
      return (
        <p role="alert" className="washi-checkout-error">
          Chưa tải được dữ liệu giải ngân.
        </p>
      );
    }
    if (!payouts.length) {
      return (
        <div className="washi-card-warm" style={{ textAlign: "center" }}>
          <p className="washi-body" style={{ margin: 0 }}>
            Chưa phát sinh khoản giải ngân.
          </p>
        </div>
      );
    }
    const totals = sumPaidPayouts(payouts);
    const groups = [
      { id: "PAID", label: "Đã giải ngân", amount: totals.net },
      { id: "PENDING", label: "Chờ xử lý giải ngân" },
      { id: "HOLDING", label: "Đang giữ trong thời hạn bảo vệ" },
      { id: "BLOCKED", label: "Chờ xác định biểu phí" },
      { id: "DISPUTE", label: "Tạm giữ do tranh chấp" },
      { id: "CANCELLED", label: "Đã hủy" },
    ];
    const visiblePayouts = payouts.filter(
      (p) => statusFilter === "ALL" || payoutBucket(p) === statusFilter,
    );

    return (
      <div className="washi-seller-finance-wrap">
        <section className="washi-card" aria-label="Tổng hợp giải ngân">
          <p className="washi-body-sm" style={{ margin: "0 0 12px" }}>
            Thống kê toàn thời gian theo các khoản giải ngân của bạn.
          </p>
          <div
            className="washi-seller-filter-bar"
            style={{ borderBottom: "none", paddingBottom: 0 }}
          >
            {groups.map((group) => (
              <button
                type="button"
                key={group.id}
                className={`washi-seller-filter-btn ${statusFilter === group.id ? "is-active" : ""}`}
                aria-pressed={statusFilter === group.id}
                onClick={() =>
                  setStatusFilter(statusFilter === group.id ? "ALL" : group.id)
                }
              >
                {group.label} (
                {payouts.filter((p) => payoutBucket(p) === group.id).length})
                {group.amount !== undefined ? (
                  <> · {money(group.amount)}</>
                ) : null}
              </button>
            ))}
          </div>
          <dl className="washi-seller-finance-dl">
            <div>
              <dt>Giá trị trước phí của các khoản đã giải ngân</dt>
              <dd>{money(totals.gross)}</dd>
            </div>
            <div>
              <dt>Phí đã khấu trừ trên khoản đã giải ngân</dt>
              <dd>{money(totals.fee)}</dd>
            </div>
            {walletBalance !== undefined ? (
              <div>
                <dt>Số dư khả dụng</dt>
                <dd>{money(walletBalance)}</dd>
              </div>
            ) : null}
          </dl>
        </section>

        <div className="washi-seller-table-card">
          <div className="washi-seller-table-head">
            <h3 aria-live="polite">
              Sao kê giải ngân theo đơn hàng ({visiblePayouts.length})
            </h3>
            {statusFilter !== "ALL" ? (
              <WashiButton
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setStatusFilter("ALL")}
              >
                Hiện tất cả
              </WashiButton>
            ) : null}
          </div>
          <table className="washi-inv-table">
            <thead>
              <tr>
                <th>Đơn hàng</th>
                <th>Giá trị ghi nhận</th>
                <th>Phí sàn</th>
                <th>Sau phí</th>
                <th>Hạn bảo vệ 7 ngày</th>
                <th style={{ textAlign: "right" }}>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {visiblePayouts.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    style={{
                      padding: "28px 16px",
                      textAlign: "center",
                      color: "var(--washi-ink-secondary)",
                    }}
                  >
                    Chưa có khoản giải ngân nào trong bộ lọc này.
                  </td>
                </tr>
              ) : (
                visiblePayouts.map((p) => (
                  <tr key={p.id}>
                    <td className="washi-mono" style={{ fontWeight: 700 }}>
                      {resolveOrderCode(p.orderId)}
                    </td>
                    <td className="washi-mono">{money(p.grossAmount)}</td>
                    <td
                      className="washi-mono"
                      style={{ color: "var(--washi-gold)" }}
                    >
                      {p.settlementBlocked
                        ? "Chưa xác định"
                        : money(p.platformFeeAmount ?? 0)}
                    </td>
                    <td
                      className="washi-mono"
                      style={{
                        fontWeight: 700,
                        color: "var(--washi-emerald)",
                      }}
                    >
                      {p.settlementBlocked
                        ? "Chưa xác định"
                        : money(p.netPayoutAmount)}
                    </td>
                    <td className="washi-body-sm">
                      {p.paidAt
                        ? `Đã trả ${new Date(p.paidAt).toLocaleDateString("vi-VN")}`
                        : p.holdUntil
                          ? `Mở khóa dự kiến: ${new Date(p.holdUntil).toLocaleDateString("vi-VN")}`
                          : "Chờ đối soát"}
                      {p.disputeReason ? (
                        <div
                          style={{
                            color: "var(--washi-vermilion)",
                            fontSize: 12,
                            marginTop: 2,
                          }}
                        >
                          {p.disputeReason}
                        </div>
                      ) : null}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <Badge value={p.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Fallback for MOCK_MODE
  const rev = sellerRevenueMetrics(state, sellerId);
  return (
    <div className="washi-seller-finance-wrap">
      <div className="washi-seller-finance-grid">
        <div className="washi-seller-finance-card">
          <span className="washi-seller-kpi-label">Doanh thu đã giải ngân</span>
          <strong
            className="washi-seller-kpi-value"
            style={{ color: "var(--washi-emerald)" }}
          >
            {money(rev.settledRevenue)}
          </strong>
          <small className="washi-body-sm">
            Đã qua 7 ngày sau giao hàng thành công
          </small>
        </div>

        <div className="washi-seller-finance-card">
          <span className="washi-seller-kpi-label">
            Đang tạm giữ đối soát
          </span>
          <strong
            className="washi-seller-kpi-value"
            style={{ color: "var(--washi-gold)" }}
          >
            {money(rev.pendingSettlement)}
          </strong>
          <small className="washi-body-sm">
            Đang trong thời hạn bảo vệ đổi trả 7 ngày
          </small>
        </div>

        <div className="washi-seller-finance-card">
          <span className="washi-seller-kpi-label">
            Bồi thường cọc quá hạn (70%)
          </span>
          <strong
            className="washi-seller-kpi-value"
            style={{ color: "var(--washi-info)" }}
          >
            {money(rev.depositCompensation)}
          </strong>
          <small className="washi-body-sm">
            Từ các phiên người thắng quá hạn thanh toán
          </small>
        </div>

        <div className="washi-seller-finance-card">
          <span className="washi-seller-kpi-label">
            Số dư khả dụng trong ví
          </span>
          <strong className="washi-seller-kpi-value">
            {money(rev.walletBalance)}
          </strong>
          <small className="washi-body-sm">
            Có thể rút tiền về tài khoản ngân hàng
          </small>
        </div>
      </div>

      <div className="washi-seller-table-card">
        <div className="washi-seller-table-head">
          <h3>Danh sách giao dịch giải ngân theo đơn</h3>
        </div>
        <table className="washi-inv-table">
          <thead>
            <tr>
              <th>Mã đơn</th>
              <th>Thời gian giao &amp; Kế hoạch giải ngân</th>
              <th>Giá trị thanh toán</th>
              <th style={{ textAlign: "right" }}>Trạng thái giải ngân</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  style={{
                    padding: "28px 16px",
                    textAlign: "center",
                    color: "var(--washi-ink-secondary)",
                  }}
                >
                  Chưa có giao dịch giải ngân phát sinh.
                </td>
              </tr>
            ) : (
              orders.map((o) => (
                <tr key={o.id}>
                  <td className="washi-mono" style={{ fontWeight: 700 }}>
                    #{o.id}
                  </td>
                  <td className="washi-body-sm">
                    {o.deliveredAt
                      ? `Đủ 7 ngày vào ${date(o.deliveredAt + 7 * 86400000)}`
                      : o.shipping === "DELIVERY_FAILED"
                        ? `Sự cố giao nhận: ${text(o.deliveryIssue?.reason ?? "DELIVERY_FAILED")}`
                        : "Chưa giao thành công"}
                  </td>
                  <td className="washi-mono" style={{ fontWeight: 700 }}>
                    {money(o.total)}
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <Badge value={o.settlement} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
