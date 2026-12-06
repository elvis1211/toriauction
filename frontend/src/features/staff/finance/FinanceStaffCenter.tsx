import { paginate } from "../../../shared/presentation/pagination";
import { PageNavigation } from "../../../shared/ui/PageNavigation";
import { TableScroll } from "../../../shared/ui/TableScroll";
import { StatusBadge } from "../../../shared/ui";
import { mapOrderShipping, mapTaskTypeLabel } from "../../../shared/presentation/statusMapper";
import { useState, useEffect, useCallback } from "react";
import { useLab, useUser } from "../../../lab/store";
import { Badge, money, PageHead, Modal, text } from "../../../lab/ui";
import { sprintBApi, type StaffTaskDTO, type StaffGroupStatsDTO } from "../../../services/api/sprintBApi";
import { sprintCApi, type ConsignmentResponseDTO } from "../../../services/api/sprintCApi";
import { orderApi, resolveOrderCode, type OrderResponseDTO, type PayoutResponseDTO, type ProviderStatusDTO, type RefundRecordDTO, type VnpayAttempt, type ApprovedFeePolicy } from "../../../services/api/orderApi";
import { auctionApi, type WinnerPaymentObligationDTO } from "../../../services/api/auctionApi";
import { MOCK_MODE } from "../../../lab/services/labService";

const serviceTypeByOrder: Record<OrderResponseDTO["orderType"], ApprovedFeePolicy["serviceType"]> = {
  FIXED_PRICE: "FIXED_PRICE",
  ONLINE_AUCTION: "ONLINE_CONSIGNMENT",
  PREMIUM_AUCTION: "PREMIUM_CONSIGNMENT",
};

const refundLabels: Record<string, string> = {
  REFUND_PENDING: "Chờ xác nhận hoàn tiền",
  GATEWAY_UNKNOWN: "Chờ đối soát kết quả hoàn tiền VNPay",
  REFUNDED_GATEWAY: "Nhà cung cấp đã xác nhận hoàn tiền",
  REFUND_FAILED: "Hoàn tiền thất bại · cần đối soát",
  BLOCKED_BY_PROVIDER: "Tạm chặn do thiếu cấu hình nhà cung cấp",
  REFUNDED_SIMULATED: "Bản ghi thử nghiệm · cần đối soát",
};

export interface PayoutActionEligibility {
  canApplyFeePolicy: boolean;
  applyFeeBlockReason: string | null;
  canReleasePayout: boolean;
  releaseBlockReason: string | null;
  restrictionSummary: string | null;
}

export function evaluatePayoutActions(
  payout: PayoutResponseDTO,
  order: OrderResponseDTO | undefined,
  feePolicies: readonly ApprovedFeePolicy[],
  canExecuteFinance: boolean,
  nowMs: number = Date.now(),
): PayoutActionEligibility {
  if (payout.status === "PAID") {
    return {
      canApplyFeePolicy: false,
      applyFeeBlockReason: "Khoản giải ngân đã hoàn tất thanh toán.",
      canReleasePayout: false,
      releaseBlockReason: "Khoản giải ngân đã hoàn tất thanh toán.",
      restrictionSummary: null,
    };
  }
  if (payout.status === "CANCELLED") {
    return {
      canApplyFeePolicy: false,
      applyFeeBlockReason: "Khoản giải ngân đã bị hủy.",
      canReleasePayout: false,
      releaseBlockReason: "Khoản giải ngân đã bị hủy.",
      restrictionSummary: "Đã hủy giải ngân",
    };
  }

  const returnBlocking =
    payout.status === "DISPUTE_LOCKED" ||
    order?.status === "CANCELLED" ||
    Boolean(order?.payoutLocked) ||
    ["PENDING", "APPROVED", "RECEIVED"].includes((order?.returnsStatus || "").toUpperCase());

  if (returnBlocking) {
    const reason = "Đang khóa do khiếu nại / đổi trả (BR-FIN-01)";
    return {
      canApplyFeePolicy: false,
      applyFeeBlockReason: reason,
      canReleasePayout: false,
      releaseBlockReason: reason,
      restrictionSummary: reason,
    };
  }

  if (!canExecuteFinance) {
    const reason = "Chỉ nhân sự nhóm Tài chính (FINANCE) mới được thao tác";
    return {
      canApplyFeePolicy: false,
      applyFeeBlockReason: reason,
      canReleasePayout: false,
      releaseBlockReason: reason,
      restrictionSummary: "Chế độ giám sát chỉ xem",
    };
  }

  const matchingPolicies = order
    ? feePolicies.filter((policy) => policy.serviceType === serviceTypeByOrder[order.orderType])
    : [];
  const hasEffectivePolicyOption = matchingPolicies.length > 0;
  const applyFeeBlockReason = hasEffectivePolicyOption
    ? null
    : "Chưa có biểu phí được phê duyệt cho loại đơn này";

  const feePolicyPending =
    Boolean(payout.settlementBlocked) ||
    (payout.feePolicyStatus || "").toUpperCase() !== "SETTLEMENT_APPROVED";

  const holdUntilMs = payout.holdUntil ? Date.parse(payout.holdUntil) : Number.NaN;
  const holdPeriodActive = !Number.isNaN(holdUntilMs) && nowMs < holdUntilMs;

  const deliveryVerified =
    order != null &&
    order.status !== "CANCELLED" &&
    (order.shippingStatus === "DELIVERED" || order.status === "DELIVERED" || order.status === "COMPLETED") &&
    Boolean(order.carrierDeliveryConfirmed);

  const paymentConfirmed = order != null && order.paymentStatus === "PAID";

  let releaseBlockReason: string | null = null;
  if (feePolicyPending) {
    releaseBlockReason = hasEffectivePolicyOption
      ? "Cần áp dụng biểu phí đã duyệt trước khi giải ngân"
      : "Chưa có biểu phí phê duyệt (BLOCKED_BY_POLICY)";
  } else if (holdPeriodActive) {
    releaseBlockReason = "Chưa hết thời hạn tạm giữ bảo vệ 7 ngày";
  } else if (!deliveryVerified) {
    releaseBlockReason = "Chưa có xác nhận giao hàng hợp lệ từ vận chuyển";
  } else if (!paymentConfirmed) {
    releaseBlockReason = "Đơn hàng chưa hoàn tất thanh toán / đối soát COD";
  }

  const restrictionSummary =
    !hasEffectivePolicyOption && releaseBlockReason
      ? releaseBlockReason
      : holdPeriodActive && feePolicyPending
      ? "Tạm giữ 7 ngày · Chờ biểu phí"
      : releaseBlockReason;

  return {
    canApplyFeePolicy: hasEffectivePolicyOption,
    applyFeeBlockReason,
    canReleasePayout: releaseBlockReason === null,
    releaseBlockReason,
    restrictionSummary,
  };
}

export function FinanceStaffCenter() {
  const { notify } = useLab();
  const u = useUser();

  const [tab, setTabState] = useState<"payouts" | "orders" | "obligations" | "tasks">("payouts");
  const [payoutPage, setPayoutPage] = useState(1);
  const FINANCE_PAGE_SIZE = 15;
  const [financeSearch, setFinanceSearch] = useState("");
  const [financeStatus, setFinanceStatus] = useState("ALL");
  const [ordersPage, setOrdersPage] = useState(1);
  const [payouts, setPayouts] = useState<PayoutResponseDTO[]>([]);
  const [orders, setOrders] = useState<OrderResponseDTO[]>([]);
  const orderById = new Map(orders.map(order => [order.id, order]));
  const [refunds, setRefunds] = useState<RefundRecordDTO[]>([]);
  const refundByOrder = new Map(refunds.map(refund => [refund.orderId, refund]));
  const [obligations, setObligations] = useState<WinnerPaymentObligationDTO[]>([]);
  const [consignments, setConsignments] = useState<ConsignmentResponseDTO[]>([]);
  const [tasks, setTasks] = useState<StaffTaskDTO[]>([]);
  const [stats, setStats] = useState<StaffGroupStatsDTO | null>(null);
  const [providerStatus, setProviderStatus] = useState<ProviderStatusDTO | null>(null);
  const [loading, setLoading] = useState<boolean>(!MOCK_MODE);
  const [loadError, setLoadError] = useState(false);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const setTab = (next: typeof tab) => { setTabState(next); setFinanceSearch(""); setFinanceStatus("ALL"); setPayoutPage(1); setOrdersPage(1); };

  // Fee Policy Modal
  const [policyTarget, setPolicyTarget] = useState<PayoutResponseDTO | null>(null);
  const [feePolicies, setFeePolicies] = useState<ApprovedFeePolicy[]>([]);
  const [policyRef, setPolicyRef] = useState("");
  const policyOrder = policyTarget ? orderById.get(policyTarget.orderId) : undefined;
  const policyOptions = policyOrder ? feePolicies.filter(policy => policy.serviceType === serviceTypeByOrder[policyOrder.orderType]) : [];
  const selectedPolicy = policyOptions.find(policy => policy.policyCode === policyRef);

  const canExecuteFinance = Boolean(u?.groups?.includes("FINANCE"));
  const isReadOnlyAdmin = u?.role === "ADMIN" && !canExecuteFinance;
  const hasPermission = canExecuteFinance;

  const loadData = useCallback(async () => {
    if (MOCK_MODE) return;
    setLoading(true);
    setLoadError(false);
    try {
      const [payRes, ordRes, refRes, oblRes, consRes, taskRes, statRes, provRes, policyRes] = await Promise.allSettled([
        orderApi.getFinanceAllPayouts(),
        orderApi.staffGetFinanceOrders(),
        orderApi.staffGetRefunds(),
        auctionApi.staffGetWinnerObligations(),
        sprintCApi.staffGetConsignmentRequests(),
        sprintBApi.getStaffGroupTasks("FINANCE"),
        sprintBApi.getStaffGroupStats("FINANCE"),
        orderApi.getProviderStatus(),
        orderApi.getApprovedFeePolicies(),
      ]);

      setLoadError([payRes, ordRes, refRes, oblRes, consRes, taskRes, statRes, policyRes].some(result => result.status === "rejected"));
      if (payRes.status === "fulfilled") setPayouts(payRes.value?.data || []);
      if (ordRes.status === "fulfilled") setOrders(ordRes.value?.data || []);
      if (refRes.status === "fulfilled") setRefunds(refRes.value?.data || []);
      if (oblRes.status === "fulfilled") setObligations(oblRes.value);
      if (consRes.status === "fulfilled") setConsignments(consRes.value);
      if (taskRes.status === "fulfilled") setTasks(taskRes.value);
      if (statRes.status === "fulfilled") setStats(statRes.value);
      setFeePolicies(policyRes.status === "fulfilled" ? policyRes.value?.data || [] : []);
      if (provRes.status === "fulfilled" && provRes.value?.data) setProviderStatus(provRes.value.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleApplyPolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!policyTarget || !selectedPolicy) return;
    setWorkingId(policyTarget.id);
    try {
      await orderApi.applyFinanceFeePolicy(policyTarget.id, selectedPolicy.commissionRate, selectedPolicy.fixedFee, selectedPolicy.policyCode);
      notify("Đã áp dụng biểu phí sàn cho khoản giải ngân.");
      setPolicyTarget(null);
      await loadData();
    } catch (err) {
      notify((err instanceof Error ? err.message : "") || "Không thể áp dụng biểu phí.");
    } finally {
      setWorkingId(null);
    }
  };

  const handleReleasePayout = async (payoutId: string) => {
    setWorkingId(payoutId);
    try {
      await orderApi.releasePayout(payoutId);
      notify("Đã giải ngân thành công vào ví người bán!");
      await loadData();
    } catch (err) {
      notify((err instanceof Error ? err.message : "") || "Không thể giải ngân (có thể chưa đủ 7 ngày hoặc đang khóa tranh chấp).");
    } finally {
      setWorkingId(null);
    }
  };

  const [queryOrder, setQueryOrder] = useState<OrderResponseDTO | null>(null);
  const [attempts, setAttempts] = useState<VnpayAttempt[]>([]);
  const [queryMessage, setQueryMessage] = useState("");
  const loadAttempts = async (order: OrderResponseDTO) => {
    setAttempts((await orderApi.listVnpayAttempts(order.id)).data ?? []);
  };

  const openQuery = async (order: OrderResponseDTO) => {
    setQueryOrder(order);
    setAttempts([]);
    setQueryMessage("");
    setWorkingId(order.id);
    try {
      await loadAttempts(order);
    } catch {
      setQueryMessage("Không tải được danh sách giao dịch VNPAY.");
    } finally {
      setWorkingId(null);
    }
  };

  const queryAttempt = async (order: OrderResponseDTO, attempt: VnpayAttempt) => {
    setWorkingId(order.id);
    setQueryMessage("");
    try {
      await orderApi.queryVnpayAttempt(order.id, attempt.id);
      await loadAttempts(order);
      await loadData();
      setQueryMessage("Đã cập nhật trạng thái theo kết quả VNPAY.");
    } catch (error) {
      setQueryMessage(error instanceof Error ? error.message : "Chưa xác minh được giao dịch.");
    } finally {
      setWorkingId(null);
    }
  };

  const [codOrder, setCodOrder] = useState<OrderResponseDTO | null>(null);
  const [codAmount, setCodAmount] = useState("");
  const [codReference, setCodReference] = useState("");
  const handleReconcileCod = async (order: OrderResponseDTO) => {
    setWorkingId(order.id);
    try {
      await orderApi.reconcileCodPayment(order.id, Number(codAmount), codReference.trim());
      setCodOrder(null);
      notify(`Đã xác nhận đối soát thu hộ COD cho đơn ${order.orderCode}.`);
      await loadData();
    } catch (err) {
      notify((err instanceof Error ? err.message : "") || "Không thể đối soát COD.");
    } finally {
      setWorkingId(null);
    }
  };

  const handleExecuteRefund = async (order: OrderResponseDTO) => {
    setWorkingId(order.id);
    try {
      await orderApi.executeOrderRefund(order.id, order.totalAmount, `Hoàn tiền đơn ${order.orderCode}`);
      notify(`Đã ghi hồ sơ chờ hoàn tiền cho đơn ${order.orderCode}.`);
      await loadData();
    } catch (err) {
      notify((err instanceof Error ? err.message : "") || "Không thể thực thi hoàn tiền.");
    } finally {
      setWorkingId(null);
    }
  };

  const handleForfeitWinner = async (obl: WinnerPaymentObligationDTO) => {
    setWorkingId(obl.id);
    try {
      await auctionApi.financeProcessWinnerDefault(obl.id, "Quá hạn 24 giờ không thanh toán");
      notify("Đã xử lý quá hạn thanh toán: tịch thu cọc và chia 70% Seller / 30% Sàn.");
      await loadData();
    } catch (err) {
      notify((err instanceof Error ? err.message : "") || "Không thể xử lý quá hạn cọc.");
    } finally {
      setWorkingId(null);
    }
  };

  const handleSyncGatewayRefund = async (refund: RefundRecordDTO) => {
    setWorkingId(refund.id);
    try {
      await orderApi.syncFinanceGatewayRefund(refund.id);
      notify("Đã đồng bộ hoàn tiền VNPAY thành công.");
      await loadData();
    } catch (err) {
      notify((err instanceof Error ? err.message : "") || "Không thể đồng bộ hoàn tiền qua cổng VNPAY.");
    } finally {
      setWorkingId(null);
    }
  };

  const handleTaskAction = async (taskId: string, action: "claim" | "release") => {
    if (workingId) return;
    setWorkingId(taskId);
    try {
      if (action === "claim") await sprintBApi.claimTask(taskId);
      else await sprintBApi.releaseTask(taskId, "Trả lại hàng đợi");
      notify(action === "claim" ? "Đã nhận nhiệm vụ Tài chính." : "Đã trả nhiệm vụ về hàng đợi.");
      await loadData();
    } catch (err) {
      notify((err instanceof Error ? err.message : "") || "Không thể cập nhật nhiệm vụ.");
    } finally {
      setWorkingId(null);
    }
  };

  const matchesFinance = (status: string, values: Array<string | undefined>) =>
    (financeStatus === "ALL" || financeStatus === status) && (!financeSearch.trim() || values.some(value => value?.toLowerCase().includes(financeSearch.trim().toLowerCase())));
  const payoutPagination = paginate(payouts.filter(p => matchesFinance(p.status, [p.id, p.orderId, orderById.get(p.orderId)?.orderCode])), payoutPage, FINANCE_PAGE_SIZE);
  const ordersPagination = paginate(orders.filter(o => matchesFinance(o.status, [o.id, o.orderCode])), ordersPage, FINANCE_PAGE_SIZE);
  const pendingPayoutCount = payouts.filter((p) => p.status !== "PAID" && p.status !== "CANCELLED").length;
  const codPendingCount = orders.filter((o) => o.paymentMethod === "COD" && o.paymentStatus !== "PAID").length;
  const pendingObligationCount = obligations.filter((o) => o.status === "PENDING").length;

  return (
    <main className="container section" style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <PageHead
        eyebrow="BỘ PHẬN TÀI CHÍNH & ĐỐI SOÁT (FINANCE)"
        title="Trung tâm Tài chính, Đối soát & Giải ngân"
        description="Kiểm soát thời hạn tạm giữ 7 ngày, áp dụng biểu phí, giải ngân ví người bán, đối soát COD, hoàn tiền và xử lý tiền cọc đấu giá."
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
      {loadError && <p role="alert">Không thể tải đầy đủ dữ liệu tài chính. Hãy thử làm mới.</p>}
      {isReadOnlyAdmin && (
        <div
          role="status"
          style={{
            padding: "12px 16px",
            borderRadius: "8px",
            border: "1px solid var(--washi-border)",
            background: "var(--washi-warm)",
            color: "var(--washi-ink-secondary)",
            fontSize: "0.86rem",
          }}
        >
          <strong>Chế độ giám sát Quản trị (Chỉ xem):</strong> Thao tác áp dụng biểu phí, đối soát COD, hoàn tiền và giải ngân chỉ thuộc thẩm quyền nhân sự nhóm Tài chính (FINANCE).
        </div>
      )}
      {providerStatus && !providerStatus.vnpay?.configured && (
        <div
          role="status"
          style={{
            padding: "10px 14px",
            borderRadius: "8px",
            border: "1px solid var(--washi-border)",
            background: "var(--washi-warm)",
            color: "var(--washi-ink-secondary)",
            fontSize: "0.83rem",
          }}
        >
          Cổng thanh toán VNPAY đang tắt trên môi trường kiểm thử cục bộ. Mọi thao tác đồng bộ cổng và giải ngân ngoài điều kiện đều được giữ nguyên cơ chế chặn an toàn.
        </div>
      )}

      {/* Interactive Drill-Down Cards */}
      <div className="washi-operational-kpis">
        <button
          type="button"
          onClick={() => setTab("payouts")}
          style={{
            textAlign: "left",
            cursor: "pointer",
            padding: "16px",
            background: "var(--washi-card)",
            border: `1px solid ${tab === "payouts" ? "var(--washi-emerald)" : "var(--washi-border)"}`,
            borderRadius: "8px",
          }}
        >
          <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Khoản giải ngân Seller</p>
          <strong style={{ fontSize: "1.4rem", color: "var(--washi-emerald)", fontVariantNumeric: "tabular-nums" }}>
            {pendingPayoutCount} chờ / {payouts.filter((p) => p.status === "PAID").length} xong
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
            border: `1px solid ${tab === "orders" ? "var(--washi-gold)" : "var(--washi-border)"}`,
            borderRadius: "8px",
          }}
        >
          <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Đối soát COD &amp; Hoàn tiền</p>
          <strong style={{ fontSize: "1.4rem", color: "var(--washi-gold)", fontVariantNumeric: "tabular-nums" }}>
            {codPendingCount} COD · {refunds.length} hoàn tiền
          </strong>
        </button>

        <button
          type="button"
          onClick={() => setTab("obligations")}
          style={{
            textAlign: "left",
            cursor: "pointer",
            padding: "16px",
            background: "var(--washi-card)",
            border: `1px solid ${tab === "obligations" ? "var(--washi-info)" : "var(--washi-border)"}`,
            borderRadius: "8px",
          }}
        >
          <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Nghĩa vụ Winner &amp; Phí ký gửi</p>
          <strong style={{ fontSize: "1.4rem", color: "var(--washi-info)", fontVariantNumeric: "tabular-nums" }}>
            {pendingObligationCount} chờ thanh toán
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
          <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Nhiệm vụ Tài chính</p>
          <strong style={{ fontSize: "1.4rem", color: "var(--washi-vermilion)", fontVariantNumeric: "tabular-nums" }}>
            {stats?.unclaimedCount ?? 0} chờ · {stats?.inProgressCount ?? 0} đang xử lý
          </strong>
        </button>
      </div>

      {/* Sub Tabs */}
      <div style={{ display: "flex", gap: "8px", borderBottom: "1px solid var(--washi-border)", paddingBottom: "10px", flexWrap: "wrap" }}>
        {[
          ["payouts", `Giải ngân Seller (${payouts.length})`],
          ["orders", `Đối soát COD & Hoàn tiền (${orders.length})`],
          ["obligations", `Đấu giá Winner & Phí ký gửi (${obligations.length})`],
          ["tasks", `Hàng đợi nhiệm vụ (${tasks.length})`],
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

      {(tab === "payouts" || tab === "orders") && <div className="washi-ops-toolbar">
        <input type="search" className="washi-input" aria-label="Tìm bản ghi tài chính" placeholder="Tìm mã đơn hoặc khoản giải ngân…" value={financeSearch}
          onChange={event => { setFinanceSearch(event.target.value); setPayoutPage(1); setOrdersPage(1); }} />
        <select className="washi-select" aria-label="Lọc trạng thái tài chính" value={financeStatus}
          onChange={event => { setFinanceStatus(event.target.value); setPayoutPage(1); setOrdersPage(1); }}>
          <option value="ALL">Tất cả trạng thái</option>
          {[...new Set((tab === "payouts" ? payouts : orders).map(item => item.status))].sort().map(status => <option key={status} value={status}>{text(status)}</option>)}
        </select>
      </div>}
      {tab === "payouts" && (
        <section className="panel" style={{ padding: "20px", background: "var(--washi-card)", border: "1px solid var(--washi-border)", borderRadius: "8px" }}>
          <TableScroll className="table-wrap" style={{ overflowX: "auto" }} pinActions>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--washi-border)", background: "var(--washi-warm)" }}>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Đơn hàng</th>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Gross / Phí / Net</th>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Thời hạn 7 ngày</th>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Trạng thái</th>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)", textAlign: "right" }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {payoutPagination.total === 0 ? (
                  <tr><td colSpan={5} style={{ padding: "32px", textAlign: "center", color: "var(--washi-ink-muted)" }}>Chưa có bản ghi giải ngân nào.</td></tr>
                ) : (
                  payoutPagination.items.map((p) => {
                    const payoutOrder = orderById.get(p.orderId);
                    const eligibility = evaluatePayoutActions(p, payoutOrder, feePolicies, canExecuteFinance);
                    return (
                    <tr key={p.id} data-payout-id={p.id} style={{ borderBottom: "1px solid var(--washi-warm)" }}>
                      <td style={{ padding: "12px 14px", fontWeight: 600 }}>Đơn {resolveOrderCode(payoutOrder ?? p.orderId)}</td>
                      <td style={{ padding: "12px 14px", fontVariantNumeric: "tabular-nums" }}>
                        <div>Thu: {money(p.grossAmount)} · Phí: {money((p.platformFeeAmount || 0) + (p.fixedFeeAmount || 0))}</div>
                        <strong style={{ color: "var(--washi-emerald)" }}>Thực trả: {money(p.netPayoutAmount)}</strong>
                      </td>
                      <td style={{ padding: "12px 14px", fontSize: "0.83rem", color: "var(--washi-ink-secondary)" }}>
                        {p.paidAt ? `Đã trả ${new Date(p.paidAt).toLocaleDateString("vi-VN")}` : p.holdUntil ? `Hết hạn giữ: ${new Date(p.holdUntil).toLocaleDateString("vi-VN")}` : "Chờ giao hàng"}
                      </td>
                      <td style={{ padding: "12px 14px" }}>
                        <div style={{ display: "flex", flexDirection: "column", gap: "4px", alignItems: "flex-start" }}>
                          <Badge value={p.status} />
                          {p.status !== "PAID" && p.status !== "CANCELLED" && (p.settlementBlocked || p.feePolicyStatus === "BLOCKED_BY_POLICY" || p.feePolicyStatus === "PENDING_FEE_POLICY") && (
                            <span style={{ fontSize: "0.74rem", color: "var(--washi-ink-secondary)" }}>
                              Chưa có biểu phí phê duyệt
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ padding: "12px 14px", textAlign: "right" }}>
                        <div style={{ display: "flex", flexDirection: "column", gap: "6px", alignItems: "flex-end" }}>
                          {p.status === "PAID" ? (
                            <span style={{ fontSize: "0.8rem", color: "var(--washi-ink-muted)" }}>Đã tất toán</span>
                          ) : p.status === "CANCELLED" ? (
                            <span style={{ fontSize: "0.8rem", color: "var(--washi-ink-muted)" }}>Đã hủy</span>
                          ) : (
                            <>
                              <div style={{ display: "flex", gap: "6px", justifyContent: "flex-end", flexWrap: "wrap" }}>
                                <button
                                  type="button"
                                  disabled={!eligibility.canApplyFeePolicy || workingId === p.id}
                                  title={eligibility.applyFeeBlockReason || "Áp dụng biểu phí đã được phê duyệt"}
                                  onClick={() => { setPolicyRef(""); setPolicyTarget(p); }}
                                  style={{
                                    padding: "5px 10px",
                                    borderRadius: "4px",
                                    border: `1px solid ${eligibility.canApplyFeePolicy ? "rgba(59,130,246,0.5)" : "var(--washi-border)"}`,
                                    background: eligibility.canApplyFeePolicy ? "var(--washi-info-soft)" : "var(--washi-warm)",
                                    color: eligibility.canApplyFeePolicy ? "var(--washi-info)" : "var(--washi-ink-muted)",
                                    fontSize: "0.78rem",
                                    cursor: eligibility.canApplyFeePolicy ? "pointer" : "not-allowed",
                                    opacity: eligibility.canApplyFeePolicy ? 1 : 0.78,
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  Áp dụng biểu phí
                                </button>
                                <button
                                  type="button"
                                  disabled={!eligibility.canReleasePayout || workingId === p.id}
                                  title={eligibility.releaseBlockReason || "Phê duyệt giải ngân vào ví người bán"}
                                  onClick={() => handleReleasePayout(p.id)}
                                  style={{
                                    padding: "5px 12px",
                                    borderRadius: "4px",
                                    border: eligibility.canReleasePayout ? "none" : "1px solid var(--washi-border)",
                                    background: eligibility.canReleasePayout ? "var(--washi-emerald)" : "var(--washi-warm)",
                                    color: eligibility.canReleasePayout ? "#fff" : "var(--washi-ink-muted)",
                                    fontWeight: 600,
                                    fontSize: "0.78rem",
                                    cursor: eligibility.canReleasePayout ? "pointer" : "not-allowed",
                                    opacity: eligibility.canReleasePayout ? 1 : 0.78,
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  Giải ngân ngay
                                </button>
                              </div>
                              {eligibility.restrictionSummary && (
                                <span style={{ fontSize: "0.74rem", color: "var(--washi-ink-secondary)", maxWidth: 280, textAlign: "right" }}>
                                  {eligibility.restrictionSummary}
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );})
                )}
              </tbody>
            </table>
          </TableScroll>
          <PageNavigation {...payoutPagination} noun="khoản giải ngân" onChange={setPayoutPage} />
        </section>
      )}

      {tab === "orders" && (
        <section className="panel" style={{ padding: "20px", background: "var(--washi-card)", border: "1px solid var(--washi-border)", borderRadius: "8px", display: "flex", flexDirection: "column", gap: "16px" }}>
          <TableScroll className="table-wrap" style={{ overflowX: "auto" }} pinActions>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--washi-border)", background: "var(--washi-warm)" }}>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Mã đơn</th>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Thanh toán / Giá trị</th>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Trạng thái đơn &amp; Giao hàng</th>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)", textAlign: "right" }}>Đối soát &amp; Hoàn tiền</th>
                </tr>
              </thead>
              <tbody>
                {ordersPagination.items.map((o) => {
                  const refund = refundByOrder.get(o.id);
                  return <tr key={o.id} data-order-id={o.id} style={{ borderBottom: "1px solid var(--washi-warm)" }}>
                    <td style={{ padding: "12px 14px", fontWeight: 600 }}>{o.orderCode}</td>
                    <td style={{ padding: "12px 14px", fontVariantNumeric: "tabular-nums" }}>
                      <div>{text(o.paymentMethod)} · <Badge value={o.paymentStatus} /></div>
                      <strong>{money(o.totalAmount)}</strong>
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                        <Badge value={o.status} />
                        <StatusBadge visual={mapOrderShipping(o)} />
                      </div>
                    </td>
                    <td style={{ padding: "12px 14px", textAlign: "right" }}>
                      <div style={{ display: "flex", gap: "6px", justifyContent: "flex-end", flexWrap: "wrap" }}>
                        {o.paymentMethod === "VNPAY" && u?.groups?.includes("FINANCE") && (
                          <button className="button" onClick={() => void openQuery(o)}>Kiểm tra VNPAY</button>
                        )}
                        {o.paymentMethod === "COD" && o.paymentStatus !== "PAID" && o.shippingStatus === "DELIVERED" && o.carrierDeliveryConfirmed && (
                          <button
                            type="button"
                            disabled={!hasPermission || workingId === o.id}
                            onClick={() => { setCodAmount(""); setCodReference(""); setCodOrder(o); }}
                            style={{ padding: "5px 12px", borderRadius: "4px", border: "none", background: "var(--washi-gold)", color: "#fff", fontWeight: 600, fontSize: "0.78rem", cursor: "pointer" }}
                          >
                            Đối soát thu hộ COD
                          </button>
                        )}
                        {refund && (
                          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", justifyContent: "flex-end" }}>
                            <span>{refundLabels[refund.status] ?? "Cần đối soát hoàn tiền"} · {money(refund.amount)}</span>
                            {refund.status === "REFUND_PENDING" && o.paymentMethod === "VNPAY" && (
                              <button
                                type="button"
                                disabled={!hasPermission || workingId === refund.id || !providerStatus?.vnpay?.configured}
                                title={providerStatus?.vnpay?.configured ? "Gửi yêu cầu Refund tới VNPAY" : (providerStatus?.vnpay?.blockedReason || "VNPAY Sandbox chưa cấu hình")}
                                onClick={() => void handleSyncGatewayRefund(refund)}
                                style={{
                                  padding: "5px 10px",
                                  borderRadius: "4px",
                                  border: "1px solid rgba(59,130,246,0.5)",
                                  background: providerStatus?.vnpay?.configured ? "var(--washi-info-soft)" : "transparent",
                                  color: providerStatus?.vnpay?.configured ? "var(--washi-info)" : "var(--washi-ink-secondary)",
                                  fontSize: "0.78rem",
                                  cursor: providerStatus?.vnpay?.configured ? "pointer" : "not-allowed",
                                }}
                              >
                                {providerStatus?.vnpay?.configured ? "Đồng bộ hoàn tiền VNPAY" : "Chờ cấu hình VNPAY"}
                              </button>
                            )}
                          </div>
                        )}
                        {!refund && o.returnsStatus === "RECEIVED" && o.paymentStatus === "PAID" && o.status !== "COMPLETED" && (
                          <button
                            type="button"
                            disabled={!hasPermission || workingId === o.id}
                            onClick={() => handleExecuteRefund(o)}
                            style={{ padding: "5px 12px", borderRadius: "4px", border: "1px solid var(--washi-vermilion)", background: "transparent", color: "var(--washi-vermilion)", fontSize: "0.78rem", cursor: "pointer" }}
                          >
                            Ghi yêu cầu hoàn tiền
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                })}
              </tbody>
            </table>
          </TableScroll>
          <PageNavigation {...ordersPagination} noun="đơn hàng" onChange={setOrdersPage} />
        </section>
      )}

      {tab === "obligations" && (
        <section className="panel" style={{ padding: "20px", background: "var(--washi-card)", border: "1px solid var(--washi-border)", borderRadius: "8px", display: "flex", flexDirection: "column", gap: "20px" }}>
          <div>
            <h3 style={{ margin: "0 0 12px 0", fontSize: "1.05rem", color: "var(--washi-ink)" }}>Nghĩa vụ thanh toán của Người thắng đấu giá</h3>
            {obligations.length === 0 ? (
              <div style={{ color: "var(--washi-ink-muted)" }}>Chưa có phiên đấu giá nào phát sinh nghĩa vụ thanh toán.</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {obligations.map((obl) => (
                  <div key={obl.id} style={{ padding: "14px", borderRadius: "6px", background: "var(--washi-warm)", border: "1px solid var(--washi-border)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                    <div>
                      <strong style={{ color: "var(--washi-ink)" }}>Phiên #{obl.auctionId.slice(0, 8)}</strong>
                      <div style={{ fontSize: "0.84rem", color: "var(--washi-ink)", marginTop: "2px" }}>
                        Giá trúng: {money(obl.winningPrice)} · Đã khấu trừ cọc: {money(obl.depositCredited)} · Còn phải thu: <strong style={{ color: "var(--washi-emerald)" }}>{money(obl.remainingAmount)}</strong>
                      </div>
                      <div style={{ fontSize: "0.78rem", color: "var(--washi-ink-secondary)" }}>Hạn 24h: {new Date(obl.paymentDeadline).toLocaleString("vi-VN")}</div>
                    </div>
                    <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                      <Badge value={obl.status} />
                      {obl.status === "PENDING" && (() => {
                        const deadlineExpired = obl.paymentDeadline ? Date.now() >= Date.parse(obl.paymentDeadline) : false;
                        return (
                        <>
                          <span style={{ fontSize: "0.82rem", color: "var(--washi-ink-secondary)" }}>
                            {deadlineExpired ? "Đã quá hạn thanh toán 24h" : "Trong hạn thanh toán 24h · Chờ VNPAY"}
                          </span>
                          <button
                            type="button"
                            disabled={!hasPermission || !deadlineExpired || workingId === obl.id}
                            title={!hasPermission ? "Chỉ nhân sự Tài chính được thao tác" : !deadlineExpired ? "Chỉ xử lý tịch thu cọc sau khi quá hạn 24 giờ" : "Xử lý quá hạn thanh toán"}
                            onClick={() => handleForfeitWinner(obl)}
                            style={{
                              padding: "6px 12px",
                              borderRadius: "4px",
                              border: `1px solid ${hasPermission && deadlineExpired ? "var(--washi-vermilion)" : "var(--washi-border)"}`,
                              background: "transparent",
                              color: hasPermission && deadlineExpired ? "var(--washi-vermilion)" : "var(--washi-ink-muted)",
                              fontSize: "0.8rem",
                              cursor: hasPermission && deadlineExpired ? "pointer" : "not-allowed",
                              opacity: hasPermission && deadlineExpired ? 1 : 0.72,
                            }}
                          >
                            Xử lý quá hạn (Tịch thu cọc 70/30)
                          </button>
                        </>
                        );
                      })()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 style={{ margin: "0 0 12px 0", fontSize: "1.05rem", color: "var(--washi-ink)" }}>Xác nhận thu phí dịch vụ ký gửi</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {consignments.filter((c) => c.latestProposal?.status === "ACCEPTED").map((c) => (
                <div key={c.id} style={{ padding: "12px", borderRadius: "6px", background: "var(--washi-warm)", border: "1px solid var(--washi-border)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                  <div>
                    <strong style={{ color: "var(--washi-ink)" }}>Hồ sơ ký gửi #{c.id.slice(0, 8)}</strong> ({text(c.serviceType)}) · Phí: {money(c.latestProposal?.serviceFee || 0)}
                    <div style={{ fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Trạng thái phí: {text(c.feePolicyStatus || "NONE")}</div>
                  </div>
                  {c.feePolicyStatus !== "PAID" && (
                    <span>Chờ biểu phí và chứng từ đối soát</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {tab === "tasks" && (
        <section className="panel" style={{ padding: "20px", background: "var(--washi-card)", border: "1px solid var(--washi-border)", borderRadius: "8px" }}>
          <h3 style={{ margin: "0 0 12px 0", fontSize: "1.05rem", color: "var(--washi-ink)" }}>Hàng đợi nhiệm vụ Tài chính</h3>
          {tasks.length === 0 ? (
            <div style={{ padding: "24px", color: "var(--washi-ink-muted)" }}>Không có nhiệm vụ nào.</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {tasks.map((t) => (
                <div key={t.id} style={{ padding: "12px", borderRadius: "6px", background: "var(--washi-warm)", border: "1px solid var(--washi-border)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                  <div><strong style={{ color: "var(--washi-ink)" }}>{mapTaskTypeLabel(t.taskType)}</strong> · #{t.resourceId.slice(0, 8)}</div>
                  <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                    <Badge value={t.status} />
                    {(t.status === "PENDING" || t.status === "RELEASED" || t.status === "EXPIRED") && (
                      <button
                        type="button"
                        disabled={workingId !== null}
                        onClick={() => void handleTaskAction(t.id, "claim")}
                        style={{ padding: "5px 12px", borderRadius: "4px", border: "none", background: "var(--washi-vermilion)", color: "#fff", fontSize: "0.8rem", cursor: "pointer" }}
                      >
                        Nhận việc
                      </button>
                    )}
                    {t.status === "IN_PROGRESS" && t.assignedTo === u?.id && (
                      <button
                        type="button"
                        disabled={workingId !== null}
                        onClick={() => void handleTaskAction(t.id, "release")}
                        style={{ padding: "5px 10px", borderRadius: "4px", border: "1px solid var(--washi-border)", background: "transparent", color: "var(--washi-ink)", fontSize: "0.8rem", cursor: "pointer" }}
                      >
                        Trả hàng đợi
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {queryOrder && <Modal title="Kiểm tra giao dịch VNPAY" onClose={() => { if (!workingId) setQueryOrder(null); }}>
        <p>Đơn {queryOrder.orderCode}</p>
        {workingId && <p role="status">Đang kiểm tra…</p>}
        {queryMessage && <p role="status">{queryMessage}</p>}
        {!workingId && !queryMessage && attempts.length === 0 && <p>Đơn này chưa có giao dịch VNPAY.</p>}
        {attempts.map(attempt => <div className="panel" key={attempt.id}>
          <span>{new Date(attempt.createdAt).toLocaleString("vi-VN")} · {money(attempt.amount)} · <Badge value={attempt.status} /></span>
          {attempt.reviewRequired && <p>Đang giữ giao dịch để đối soát</p>}
          <button className="button" disabled={workingId !== null} onClick={() => void queryAttempt(queryOrder, attempt)}>Truy vấn VNPAY</button>
        </div>)}
      </Modal>}
      {codOrder && <Modal title="Đối soát tiền thu hộ" onClose={() => setCodOrder(null)}>
        <p>Đơn {codOrder.orderCode} · Cần đối soát <strong>{money(codOrder.totalAmount)}</strong></p>
        <form onSubmit={event => { event.preventDefault(); void handleReconcileCod(codOrder); }}>
          <label>Số tiền trên chứng từ<input required type="number" min="1" step="1" value={codAmount} onChange={event => setCodAmount(event.target.value)} /></label>
          <label>Mã chứng từ chuyển tiền thu hộ<input required maxLength={100} value={codReference} onChange={event => setCodReference(event.target.value)} /></label>
          <button className="button" disabled={workingId !== null || !codReference.trim() || Number(codAmount) !== codOrder.totalAmount}>Xác nhận đối soát</button>
        </form>
      </Modal>}
      {/* Fee Policy Modal */}
      {policyTarget && (
        <Modal title={`Áp dụng biểu phí · Đơn ${resolveOrderCode(orderById.get(policyTarget.orderId) ?? policyTarget.orderId)}`} onClose={() => setPolicyTarget(null)}>
          <form onSubmit={handleApplyPolicy} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <label>
              Biểu phí đang hiệu lực
              <select value={policyRef} onChange={(event) => setPolicyRef(event.target.value)}>
                <option value="">Chọn biểu phí</option>
                {policyOptions.map(policy => (
                  <option key={policy.policyCode} value={policy.policyCode}>
                    {policy.policyCode} · {policy.commissionRate * 100}% · Phí cố định {money(policy.fixedFee)}
                  </option>
                ))}
              </select>
            </label>
            {!policyOptions.length && <p>Chưa có biểu phí phù hợp với loại đơn này.</p>}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
              <button type="button" onClick={() => setPolicyTarget(null)} style={{ padding: "8px 14px", background: "transparent", border: "1px solid var(--washi-border)", borderRadius: "6px", color: "var(--washi-ink)", cursor: "pointer" }}>Đóng</button>
              <button type="submit" disabled={workingId === policyTarget.id || !selectedPolicy} style={{ padding: "8px 16px", background: "var(--washi-info)", border: "none", borderRadius: "6px", color: "#fff", fontWeight: 600, cursor: "pointer" }}>Xác nhận biểu phí</button>
            </div>
          </form>
        </Modal>
      )}
    </main>
  );
}

export default FinanceStaffCenter;
