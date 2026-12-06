import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate } from "react-router-dom";
import { Wallet as WalletIcon, LockKeyhole, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { useLab, useUser } from "../../../lab/store";
import { MOCK_MODE } from "../../../lab/services/labService";
import {
  auctionApi,
  type HistoryPage,
  type WalletDTO,
  type DepositDTO,
  type WalletTransactionDTO,
} from "../../../services/api/auctionApi";
import { PageHead, money, date } from "../../../lab/ui";
import { balance } from "../../../lab/domain";
import { StatusBadge, EmptyState, Skeleton } from "../../../shared/ui";
import { mapAuctionStatus, mapDepositStatus, mapWalletTxType } from "../../../shared/presentation/statusMapper";

export function WalletPage() {
  const user = useUser();
  return user?.role === "SELLER" ? <Navigate replace to="/seller?tab=finance" /> : <BuyerWallet key={user?.id} />;
}

function BuyerWallet() {
  const { state, run, busy, notify } = useLab();
  const u = useUser()!;
  const [amount, setAmount] = useState<string>("1000000");
  const [tab, setTab] = useState<"ledger" | "deposits">("ledger");
  const [page, setPage] = useState(0);
  const [retry, setRetry] = useState(0);
  const [realBalance, setRealBalance] = useState<WalletDTO>();
  const [balanceFailed, setBalanceFailed] = useState(false);
  const [historyFailed, setHistoryFailed] = useState(false);
  const [ledger, setLedger] = useState<HistoryPage<WalletTransactionDTO>>();
  const [deposits, setDeposits] = useState<HistoryPage<DepositDTO>>();
  const [historyLoading, setHistoryLoading] = useState(!MOCK_MODE);

  useEffect(() => {
    if (MOCK_MODE) return;
    let active = true;
    setBalanceFailed(false);
    void auctionApi.buyerGetWallet().then(result => {
      if (active) setRealBalance(result);
    }).catch(() => { if (active) setBalanceFailed(true); });
    return () => { active = false; };
  }, [retry]);

  useEffect(() => {
    if (MOCK_MODE) return;
    let active = true;
    setHistoryLoading(true);
    setHistoryFailed(false);
    const failed = () => { if (active) setHistoryFailed(true); };
    const request = tab === "ledger"
      ? auctionApi.buyerGetWalletTransactions(page).then(result => { if (active) setLedger(result); })
      : auctionApi.buyerGetDeposits(page).then(result => { if (active) setDeposits(result); });
    void request.catch(failed).finally(() => { if (active) setHistoryLoading(false); });
    return () => { active = false; };
  }, [tab, page, retry]);

  function selectTab(next: typeof tab) {
    if (next === tab) return;
    setTab(next);
    setPage(0);
  }

  const mockLocked = state.deposits
    .filter((d) => d.buyer === u?.id && d.status === "LOCKED")
    .reduce((n, d) => n + d.amount, 0);

  const locked = MOCK_MODE ? mockLocked : realBalance?.lockedBalance;
  const userBalance = MOCK_MODE ? balance(state, u.id) : realBalance?.availableBalance;
  const userDeposits = MOCK_MODE
    ? state.deposits
        .filter((d) => d.buyer === u?.id)
        .map((d, idx) => {
          const auc = state.auctions.find((a) => a.id === d.auction);
          const prod = state.products.find((p) => p.id === auc?.product);
          return {
            id: `${d.auction}-${idx}`,
            auctionId: d.auction,
            productName: prod?.name || "Phiên đấu giá",
            auctionStatus: auc?.status,
            amount: d.amount,
            status: d.status,
            releasePending: false,
          };
        })
    : (deposits?.content ?? []).map((d) => {
      const auction = state.auctions.find(a => a.id === d.auctionId);
      return {
        id: d.id,
        auctionId: d.auctionId,
        productName: state.products.find(p => p.id === auction?.product)?.name || "Phiên #" + d.auctionId,
        auctionStatus: auction?.status,
        amount: Number(d.amount ?? 0),
        status: d.status,
        releasePending: d.status === "RETURNED" && !d.releaseVerified,
      };
    });
  const userLedger = MOCK_MODE
    ? state.ledger
        .filter((l) => l.user === u?.id)
        .map((l, idx) => ({
          id: `mock-${idx}`,
          at: l.at,
          kind: l.kind,
          movements: [{ label: "", amount: l.amount }],
        }))
    : (ledger?.content ?? []).map((t) => {
        const parsed = Date.parse(t.createdAt);
        return {
          id: t.id,
          at: Number.isNaN(parsed) ? undefined : parsed,
          kind: t.type,
          movements: [
            { label: "Khả dụng", amount: Number(t.availableDelta) },
            { label: "Đang khóa", amount: Number(t.lockedDelta) },
          ].filter(({ amount }) => amount !== 0),
        };
      });

  const handleTopup = async (e: FormEvent) => {
    e.preventDefault();
    if (!MOCK_MODE) return;
    const val = Number(amount);
    if (val <= 0) return;
    try {
      await run({ type: "topup", amount: val });
      notify(`Đã nạp thành công ${money(val)} vào ví!`);
      await run({ type: "tick" }).catch(() => {});
    } catch (err) {
      notify((err instanceof Error ? err.message : "") || "Chưa thể nạp tiền vào ví lúc này.");
    }
  };

  const history = tab === "ledger" ? ledger : deposits;
  const loadingBalance = !MOCK_MODE && !realBalance && !balanceFailed;
  const refresh = () => setRetry(count => count + 1);

  return (
    <main className="container section" style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <PageHead
        eyebrow="VÍ THANH TOÁN & BẢO CHỨNG CỌC"
        title="Ví tiền của bạn"
        description="Quản lý số dư khả dụng phục vụ đặt cọc tham gia đấu giá (10% giá khởi điểm), theo dõi hoàn cọc tự động và lịch sử sổ cái."
      />

      {/* Balance KPI Cards */}
      <div className="washi-kpi-grid" style={{ marginBottom: 0 }}>
        <section
          className="washi-kpi-card"
          style={{ borderLeft: "3px solid var(--washi-vermilion)" }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span className="washi-kpi-label">Số dư khả dụng</span>
            <WalletIcon size={20} color="var(--washi-vermilion)" aria-hidden="true" />
          </div>
          {loadingBalance ? (
            <Skeleton width={180} height={34} />
          ) : (
            <div className="washi-kpi-value">
              {balanceFailed || userBalance === undefined ? "Chưa tải được" : money(userBalance)}
            </div>
          )}
          <small className="washi-kpi-sub">
            Có thể sử dụng để đặt cọc tham gia phiên đấu giá theo quy chế hiện hành.
          </small>
        </section>

        <section
          className="washi-kpi-card"
          style={{ borderLeft: "3px solid var(--washi-gold)" }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span className="washi-kpi-label">Tiền cọc đang tạm giữ</span>
            <LockKeyhole size={20} color="var(--washi-gold)" aria-hidden="true" />
          </div>
          {loadingBalance ? (
            <Skeleton width={160} height={34} />
          ) : (
            <div className="washi-kpi-value" style={{ color: "var(--washi-gold)" }}>
              {balanceFailed || locked === undefined ? "Chưa tải được" : money(locked)}
            </div>
          )}
          <small className="washi-kpi-sub">
            Hoàn 100% về số dư khả dụng khi không trúng giải hoặc phiên kết thúc không đạt giá sàn.
          </small>
        </section>

        <section className="washi-kpi-card">
          <h3 style={{ margin: "0 0 6px", fontSize: 15.5, fontWeight: 700 }}>Nạp tiền vào ví</h3>
          {MOCK_MODE ? (
            <form onSubmit={handleTopup} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <input
                type="number"
                min="100000"
                step="100000"
                required
                aria-label="Số tiền nạp vào ví"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Nhập số tiền (tối thiểu 100.000đ)..."
                className="washi-input"
                style={{ fontVariantNumeric: "tabular-nums" }}
              />
              <button
                type="submit"
                disabled={busy}
                className="washi-btn washi-btn-primary washi-btn-md"
                style={{ width: "100%" }}
              >
                <span>Nạp tiền ngay</span>
                <ArrowDownLeft size={16} aria-hidden="true" />
              </button>
            </form>
          ) : (
            <small className="washi-kpi-sub" style={{ lineHeight: 1.55 }}>
              Chưa hỗ trợ nạp tiền trực tiếp trên hệ thống. Bạn có thể thanh toán đơn hàng bằng phương thức được hỗ trợ tại bước thanh toán.
            </small>
          )}
        </section>
      </div>

      {balanceFailed && (
        <div className="washi-auth-notice washi-auth-notice-danger" role="alert">
          Không thể tải số dư ví.{" "}
          <button type="button" className="text-button" onClick={refresh}>
            Thử tải lại số dư
          </button>
        </div>
      )}

      {/* Tabs: Ledger vs Deposits */}
      <div className="washi-tabs" style={{ marginBottom: 0 }}>
        <button
          type="button"
          aria-pressed={tab === "ledger"}
          onClick={() => selectTab("ledger")}
          className={tab === "ledger" ? "washi-tab active" : "washi-tab"}
        >
          Sổ giao dịch ví{MOCK_MODE ? " (" + userLedger.length + ")" : ledger ? " (" + ledger.totalElements + ")" : ""}
        </button>
        <button
          type="button"
          aria-pressed={tab === "deposits"}
          onClick={() => selectTab("deposits")}
          className={tab === "deposits" ? "washi-tab active" : "washi-tab"}
        >
          Tiền cọc tham gia đấu giá{MOCK_MODE ? " (" + userDeposits.length + ")" : deposits ? " (" + deposits.totalElements + ")" : ""}
        </button>
      </div>

      {/* Tab Content */}
      {historyLoading ? (
        <p role="status">Đang tải lịch sử…</p>
      ) : historyFailed ? (
        <div className="washi-auth-notice washi-auth-notice-danger" role="alert">
          Không thể tải lịch sử.{" "}
          <button type="button" className="text-button" onClick={refresh}>
            Thử tải lại lịch sử
          </button>
        </div>
      ) : tab === "ledger" ? (
        userLedger.length === 0 ? (
          <EmptyState
            title="Chưa có giao dịch ví nào"
            description="Mọi biến động nạp tiền, tạm khóa cọc và hoàn cọc sẽ được ghi nhận minh bạch tại đây."
          />
        ) : (
          <div className="washi-ops-table-wrap table-wrap washi-wallet-history">
            <table>
              <thead>
                <tr>
                  <th>Thời gian</th>
                  <th>Loại giao dịch</th>
                  <th style={{ textAlign: "right" }}>{MOCK_MODE ? "Số tiền" : "Biến động số dư"}</th>
                </tr>
              </thead>
              <tbody>
                {userLedger.map((l) => (
                  <tr key={l.id}>
                    <td style={{ fontSize: 13.5, color: "var(--washi-ink-secondary)", whiteSpace: "nowrap" }}>
                      {date(l.at)}
                    </td>
                    <td>
                      <StatusBadge visual={mapWalletTxType(l.kind)} />
                    </td>
                    <td style={{ fontVariantNumeric: "tabular-nums", fontWeight: 600, textAlign: "right" }}>
                      {l.movements.length ? l.movements.map(({ label, amount }) => (
                        <div key={label} className="washi-wallet-movement">
                          {label && <small style={{ color: "var(--washi-ink-muted)" }}>{label} </small>}
                          <span style={{ color: amount >= 0 ? "var(--washi-emerald)" : "var(--washi-vermilion)" }}>
                            {amount >= 0 ? `+${money(amount)}` : money(amount)}
                          </span>
                        </div>
                      )) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : userDeposits.length === 0 ? (
        <EmptyState
          title="Bạn chưa đặt cọc cho phiên đấu giá nào"
          description="Khi bạn đặt cọc 10% giá khởi điểm để tham gia trả giá, khoản cọc sẽ hiển thị chi tiết trạng thái tại đây."
          action={
            <Link to="/auctions" className="washi-btn washi-btn-primary washi-btn-sm">
              Khám phá phòng đấu giá
            </Link>
          }
        />
      ) : (
        <div className="washi-ops-table-wrap table-wrap washi-wallet-history">
          <table>
            <thead>
              <tr>
                <th>Phiên đấu giá</th>
                <th>Mức cọc</th>
                <th>Trạng thái cọc</th>
                <th style={{ textAlign: "right" }}>Xem phiên</th>
              </tr>
            </thead>
            <tbody>
              {userDeposits.map((d) => (
                <tr key={d.id}>
                  <td>
                    <strong style={{ display: "block", color: "var(--washi-ink)" }}>{d.productName}</strong>
                    <small style={{ color: "var(--washi-ink-muted)" }}>
                      {d.auctionStatus ? mapAuctionStatus(d.auctionStatus).label : "Phiên đấu giá ký gửi"}
                    </small>
                  </td>
                  <td style={{ fontVariantNumeric: "tabular-nums", fontWeight: 600 }}>
                    {money(d.amount)}
                  </td>
                  <td>
                    {d.releasePending ? "Chờ đối chiếu hoàn cọc" : <StatusBadge visual={mapDepositStatus(d.status)} />}
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <Link
                      to={`/auctions/${d.auctionId}`}
                      className="washi-btn washi-btn-outline washi-btn-sm"
                    >
                      <span>Xem phiên</span>
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!MOCK_MODE && !historyFailed && history && history.totalPages > 1 && (
        <nav className="button-row" aria-label="Phân trang lịch sử" style={{ alignItems: "center" }}>
          <button
            type="button"
            className="washi-btn washi-btn-outline washi-btn-sm button small"
            disabled={historyLoading || page === 0}
            onClick={() => setPage((n) => n - 1)}
          >
            Trang trước
          </button>
          <span style={{ fontSize: 13.5, color: "var(--washi-ink-secondary)" }}>
            Trang {page + 1} / {history.totalPages}
          </span>
          <button
            type="button"
            className="washi-btn washi-btn-outline washi-btn-sm button small"
            disabled={historyLoading || page + 1 >= history.totalPages}
            onClick={() => setPage((n) => n + 1)}
          >
            Trang sau
          </button>
        </nav>
      )}
    </main>
  );
}

export default WalletPage;
