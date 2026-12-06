import "./auction-detail.css";
import { ProductImage } from "../../../components/common/ProductImage";
import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Gavel,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { useLab, useUser } from "../../../lab/store";
import { Badge, money, Countdown, Modal } from "../../../lab/ui";
import { MOCK_MODE } from "../../../lab/services/labService";
import { auctionApi, type AuctionDTO, type BidDTO } from "../../../services/api/auctionApi";
import { sprintBApi, type ProductResponseDTO } from "../../../services/api/sprintBApi";
import { policyApi } from "../../../services/api/policyApi";
import { orderApi } from "../../../services/api/orderApi";
import { profileApi, isDefaultAddress } from "../../../services/api/profileApi";
import { mapConditionLabel, mapRoleLabel } from "../../../shared/presentation/statusMapper";
import { mapLabAuctionToDto } from "./mockAuctionAdapter";

function isMockRulesAccepted(): boolean {
  try {
    return localStorage.getItem("torii.mock.auction_rules_accepted") !== "false";
  } catch {
    return true;
  }
}

export function AuctionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { state, run, notify, now } = useLab();
  const u = useUser();
  const navigate = useNavigate();

  const [realAuction, setRealAuction] = useState<AuctionDTO | null>(null);
  const [realBids, setRealBids] = useState<BidDTO[]>([]);
  const [realProduct, setRealProduct] = useState<ProductResponseDTO | null>(null);
  const [realWalletAvailable, setRealWalletAvailable] = useState<number>(0);
  const [realAcceptedRules, setRealAcceptedRules] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(!MOCK_MODE);
  const [clockOffset, setClockOffset] = useState(0);
  const [refreshFailed, setRefreshFailed] = useState(false);
  const [working, setWorking] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  const [bidAmount, setBidAmount] = useState<string>("");
  const [buyNowModal, setBuyNowModal] = useState<boolean>(false);

  // Winner checkout fields
  const [winName, setWinName] = useState<string>(u?.name || "");
  const [winPhone, setWinPhone] = useState<string>("");
  const [winAddress, setWinAddress] = useState<string>("");

  const requestVersion = useRef(0);
  const submitLock = useRef(false);

  const loadAuctionDetail = useCallback(async () => {
    if (!id || MOCK_MODE) {
      setLoading(false);
      return;
    }
    const version = ++requestVersion.current;
    setLoading(true);
    setErrorMsg("");
    try {
      const auc = await auctionApi.getAuctionDetail(id);
      if (requestVersion.current !== version) return;
      setRealAuction(auc);
      if (auc.serverTime) setClockOffset(Date.parse(auc.serverTime) - Date.now());
      setBidAmount("");

      const [bidRes, prodRes] = await Promise.allSettled([
        auctionApi.getAuctionBids(id),
        auc.productId ? sprintBApi.getProductDetails(auc.productId) : Promise.reject(new Error("no product")),
      ]);
      if (requestVersion.current !== version) return;
      if (bidRes.status === "fulfilled") setRealBids(bidRes.value);
      if (prodRes.status === "fulfilled") setRealProduct(prodRes.value);

      if (u?.role === "BUYER") {
        const [walRes, polRes, addrRes, versionRes] = await Promise.allSettled([
          auctionApi.buyerGetWallet(),
          policyApi.getMyAcceptances(),
          profileApi.getAddresses(),
          policyApi.getPolicyByCode("AUCTION_RULES"),
        ]);
        if (requestVersion.current !== version) return;
        if (walRes.status === "fulfilled") {
          setRealWalletAvailable(Number(walRes.value.availableBalance || 0));
        }
        if (polRes.status === "fulfilled") {
          const list = polRes.value.data || [];
          const latestVersion = versionRes.status === "fulfilled" ? versionRes.value.data?.latestVersionTag : undefined;
          const hasRules = !!latestVersion && list.some((a) => a.policyCode === "AUCTION_RULES" && a.versionTag === latestVersion);
          setRealAcceptedRules(hasRules);
        }
        if (addrRes.status === "fulfilled" && addrRes.value.length > 0) {
          const def = addrRes.value.find(isDefaultAddress) || addrRes.value[0];
          setWinName((prev) => prev || def.recipientName);
          setWinPhone((prev) => prev || def.phone);
          setWinAddress((prev) => prev || [def.streetAddress, def.ward, def.district, def.province].filter(Boolean).join(", "));
        }
      }
    } catch (err) {
      if (requestVersion.current === version) {
        setErrorMsg((err instanceof Error ? err.message : "") || "Không thể tải thông tin phiên đấu giá.");
      }
    } finally {
      if (requestVersion.current === version) setLoading(false);
    }
  }, [id, u?.role]);

  useEffect(() => {
    setRealAuction(null);
    setRealBids([]);
    setRealProduct(null);
    setRefreshFailed(false);
    setRealAcceptedRules(false);
    setRealWalletAvailable(0);
    setActiveImageIdx(0);
    setBidAmount("");
    void loadAuctionDetail();
    return () => {
      ++requestVersion.current;
    };
  }, [loadAuctionDetail]);

  const mockMatch = MOCK_MODE
    ? state.auctions.find((a) => a.id === id) ?? null
    : null;
  const mockMapped =
    MOCK_MODE && mockMatch ? mapLabAuctionToDto(mockMatch, state, u, now) : null;

  const auction = MOCK_MODE ? mockMapped?.auctionDto ?? null : realAuction;
  const bids = MOCK_MODE ? mockMapped?.bidsDto ?? [] : realBids;
  const product = MOCK_MODE ? mockMapped?.productDto ?? null : realProduct;
  const walletAvailable = MOCK_MODE ? mockMapped?.walletAvailable ?? 0 : realWalletAvailable;
  const acceptedRules = MOCK_MODE ? isMockRulesAccepted() : realAcceptedRules;

  const highestOwnBid = Boolean(
    bids[0]?.isOwnBid && Number(bids[0].amount) === Number(auction?.currentHighestBid),
  );

  const trackAuction =
    auction?.id === id && (auction?.status === "LIVE" || auction?.status === "SCHEDULED");
  useEffect(() => {
    if (!id || !trackAuction || MOCK_MODE || working || loading) return;
    let active = true;
    let refreshing = false;
    async function refresh() {
      if (!id || document.hidden || refreshing) return;
      refreshing = true;
      const version = requestVersion.current;
      try {
        const current = await auctionApi.getAuctionDetail(id);
        if (!active || requestVersion.current !== version) return;
        setRealAuction(current);
        setRefreshFailed(false);
        if (current.serverTime) setClockOffset(Date.parse(current.serverTime) - Date.now());
        const history = await auctionApi.getAuctionBids(id);
        if (active && requestVersion.current === version) setRealBids(history);
      } catch {
        if (active) setRefreshFailed(true);
      } finally {
        refreshing = false;
      }
    }
    const timer = window.setInterval(() => void refresh(), 5000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [id, trackAuction, working, loading]);

  const handleLockDeposit = async () => {
    if (!auction || !id || submitLock.current) return;
    if (!acceptedRules) {
      setErrorMsg("Hãy mở trang Quy chế đấu giá và chấp thuận phiên bản hiện hành.");
      return;
    }
    submitLock.current = true;
    setWorking(true);
    setErrorMsg("");
    try {
      if (MOCK_MODE) {
        await run({ type: "deposit", auction: id });
      } else {
        await auctionApi.buyerLockDeposit(id);
        await loadAuctionDetail();
      }
      notify(`Đã khóa tiền cọc ${money(auction.requiredDeposit)} trong ví thành công! Bạn đã sẵn sàng đặt giá.`);
    } catch (err) {
      setErrorMsg((err instanceof Error ? err.message : "") || "Không thể đặt cọc tham gia đấu giá.");
    } finally {
      submitLock.current = false;
      setWorking(false);
    }
  };

  const handlePlaceBid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auction || !id || highestOwnBid || submitLock.current) return;
    const val = Number(bidAmount || auction.nextMinBid || auction.startPrice);
    const minNext = auction.nextMinBid || auction.startPrice;
    if (!Number.isFinite(val) || val < minNext) {
      setErrorMsg(`Mức giá trả phải tối thiểu ${money(minNext)}.`);
      return;
    }
    submitLock.current = true;
    setWorking(true);
    setErrorMsg("");
    try {
      if (MOCK_MODE) {
        await run({
          type: "bid",
          auction: id,
          amount: val,
          key: crypto.randomUUID(),
        });
        setBidAmount("");
      } else {
        await auctionApi.buyerPlaceBid(id, {
          amount: val,
          idempotencyKey: crypto.randomUUID(),
        });
        await loadAuctionDetail();
      }
      notify(`Đặt giá ${money(val)} thành công!`);
    } catch (err) {
      setErrorMsg((err instanceof Error ? err.message : "") || "Không thể ghi nhận lượt trả giá.");
    } finally {
      submitLock.current = false;
      setWorking(false);
    }
  };

  const handleBuyNow = async () => {
    if (!auction || !id || submitLock.current) return;
    submitLock.current = true;
    setWorking(true);
    setErrorMsg("");
    try {
      if (MOCK_MODE) {
        await run({ type: "buyNow", auction: id, confirmed: true });
      } else {
        await auctionApi.buyerBuyNow(id);
        await loadAuctionDetail();
      }
      notify(`Đã kích hoạt Mua Ngay ở mức giá ${money(auction.buyNowPrice || 0)}! Vui lòng hoàn tất đơn thanh toán trong 24 giờ.`);
      setBuyNowModal(false);
    } catch (err) {
      setErrorMsg((err instanceof Error ? err.message : "") || "Không thể thực hiện Mua Ngay cho phiên này.");
    } finally {
      submitLock.current = false;
      setWorking(false);
    }
  };

  const handleWinnerCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auction || !id || submitLock.current) return;
    if (!winName.trim() || !winPhone.trim() || !winAddress.trim()) {
      setErrorMsg("Vui lòng điền đầy đủ thông tin nhận hàng.");
      return;
    }
    submitLock.current = true;
    setWorking(true);
    setErrorMsg("");
    try {
      if (MOCK_MODE) {
        const orderId = await run({
          type: "winnerPay",
          auction: id,
          recipient: winName.trim(),
          phone: winPhone.trim(),
          address: winAddress.trim(),
          result: "PAID",
        });
        notify("Đã tạo đơn thanh toán trúng đấu giá thành công!");
        if (orderId) {
          navigate(`/orders/${orderId}`);
        }
      } else {
        const res = await orderApi.buyerAuctionCheckout(id, {
          recipientName: winName.trim(),
          recipientPhone: winPhone.trim(),
          shippingAddress: winAddress.trim(),
          paymentMethod: "VNPAY",
          idempotencyKey: crypto.randomUUID(),
        });
        notify("Đã tạo đơn thanh toán trúng đấu giá thành công!");
        if (res.data?.id) {
          navigate(`/orders/${res.data.id}`);
        } else {
          await loadAuctionDetail();
        }
      }
    } catch (err) {
      setErrorMsg((err instanceof Error ? err.message : "") || "Không thể khởi tạo đơn thanh toán trúng đấu giá.");
    } finally {
      submitLock.current = false;
      setWorking(false);
    }
  };

  if (loading) {
    return (
      <main className="washi-page">
        <div className="washi-state-panel" role="status">
          <p className="washi-body" style={{ margin: 0 }}>
            Đang tải dữ liệu phiên đấu giá…
          </p>
        </div>
      </main>
    );
  }

  if (!auction) {
    return (
      <main className="washi-page">
        <div className="washi-state-panel">
          <span className="washi-micro-label">KHÔNG TÌM THẤY</span>
          <h1 className="washi-h2" style={{ marginTop: 8 }}>
            Không tìm thấy phiên đấu giá
          </h1>
          {errorMsg && (
            <p className="washi-body" style={{ color: "var(--washi-vermilion)", marginTop: 8 }}>
              {errorMsg}
            </p>
          )}
          <div style={{ marginTop: 18, display: "flex", justifyContent: "center", gap: 10, flexWrap: "wrap" }}>
            <Link to="/auctions" className="washi-btn washi-btn-primary washi-btn-md">
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Quay lại danh sách phòng đấu giá</span>
            </Link>
            {!MOCK_MODE && (
              <button
                type="button"
                className="washi-btn washi-btn-outline washi-btn-md"
                onClick={() => void loadAuctionDetail()}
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

  const biddingOpen = auction.status === "LIVE" && now + clockOffset < Date.parse(auction.endsAt);
  const isBuyer = u?.role === "BUYER";
  const currentPrice = auction.finalPrice || auction.currentHighestBid || auction.startPrice;
  const gallery =
    Array.isArray(product?.images) && product.images.length > 0
      ? product.images
      : product?.imageUrl
        ? [product.imageUrl]
        : [];
  const heroImg =
    gallery[Math.min(activeImageIdx, Math.max(0, gallery.length - 1))] ||
    "https://placehold.co/800x500/efeeea/59413e?text=Torii+Lot";
  const reserveMet = auction.reservePrice ? currentPrice >= auction.reservePrice : undefined;
  const minBid = auction.nextMinBid || auction.startPrice;
  const auctionCode = /^demo-auction-(\d+)$/i.test(auction.id)
    ? `AUC-${auction.id.replace(/^demo-auction-/i, "").padStart(3, "0")}`
    : auction.id.slice(0, 8).toUpperCase();

  const rawQuickBids =
    auction.minIncrement > 0
      ? [minBid, minBid + auction.minIncrement, minBid + auction.minIncrement * 2]
      : [minBid];
  const quickBids =
    auction.buyNowPrice && auction.buyNowPrice > 0
      ? rawQuickBids.filter((amount) => amount < auction.buyNowPrice!)
      : rawQuickBids;

  return (
    <>
      <div className="washi-breadcrumb-strip">
        <div className="washi-breadcrumb-inner">
          <nav className="washi-breadcrumbs" aria-label="Đường dẫn">
            <Link
              to="/auctions"
              style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
            >
              <ArrowLeft size={12} aria-hidden="true" />
              <span>SÀN ĐẤU GIÁ</span>
            </Link>
            {product?.categoryName ? (
              <>
                <span className="washi-breadcrumbs-sep" aria-hidden="true">/</span>
                <Link to={`/auctions?category=${encodeURIComponent(product.categoryName)}`}>
                  {product.categoryName}
                </Link>
              </>
            ) : null}
            <span className="washi-breadcrumbs-sep" aria-hidden="true">/</span>
            <span className="washi-breadcrumbs-current">{auction.productName}</span>
          </nav>
          <span className="washi-ref-tag">
            <span className="washi-ref-dot" aria-hidden="true" />
            <span>Phiên #{auctionCode}</span>
          </span>
        </div>
      </div>

      <main className="washi-page">
        <div className="washi-auction-detail-grid">
          {/* Left Column (7 cols): Gallery, Lot Details & Live Bid History */}
          <div className="washi-auction-left">
            <div className="washi-auction-stage">
              <ProductImage
                key={heroImg}
                src={heroImg}
                alt={auction.productName}
                className="auction-detail-image"
              />
              {gallery.length > 1 && (
                <span className="washi-detail-stage-badge">
                  {String(activeImageIdx + 1).padStart(2, "0")} / {String(gallery.length).padStart(2, "0")}
                </span>
              )}
            </div>

            {gallery.length > 1 && (
              <div className="washi-detail-thumbs" role="group" aria-label="Thư viện ảnh lô đấu giá">
                {gallery.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    className="washi-detail-thumb-btn"
                    aria-label={`Xem ảnh ${idx + 1}`}
                    aria-pressed={idx === activeImageIdx}
                    onClick={() => setActiveImageIdx(idx)}
                  >
                    <ProductImage
                      className="detail-thumb-img"
                      src={imgUrl}
                      alt={`${auction.productName} ảnh ${idx + 1}`}
                    />
                    <span className="washi-detail-thumb-index">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Lot Information & Specifications */}
            <section className="washi-spec-box" aria-labelledby="auction-lot-title">
              <div className="washi-spec-header">
                <strong>THÔNG TIN HIỆN VẬT &amp; THẨM ĐỊNH</strong>
                {product?.categoryName ? (
                  <span className="washi-micro-label">{product.categoryName}</span>
                ) : null}
              </div>
              <div style={{ padding: "18px 16px 14px" }}>
                <h1 id="auction-lot-title" className="washi-h2">
                  {auction.productName}
                </h1>
                <p className="washi-body" style={{ margin: "10px 0 0" }}>
                  {product?.description ||
                    "Hiện vật đã được kiểm duyệt và thẩm định thông tin trước khi mở phiên đấu giá."}
                </p>
              </div>
              <dl className="washi-spec-rows">
                <div className="washi-spec-row">
                  <dt>Tình trạng</dt>
                  <dd>{mapConditionLabel(product?.condition)}</dd>
                </div>
                <div className="washi-spec-row">
                  <dt>Số Serial / Định danh</dt>
                  <dd className="washi-mono">
                    {product?.serial || "Theo hồ sơ thẩm định"}
                  </dd>
                </div>
                <div className="washi-spec-row">
                  <dt>Thương hiệu</dt>
                  <dd>{product?.brand || "Sưu tầm tuyển chọn"}</dd>
                </div>
                <div className="washi-spec-row">
                  <dt>Người ký gửi</dt>
                  <dd>
                    {product?.sellerShopName || product?.sellerName || "Seller đối tác"}
                  </dd>
                </div>
                <div className="washi-spec-row">
                  <dt>Mở phiên</dt>
                  <dd className="washi-mono">
                    {new Date(auction.opensAt).toLocaleString("vi-VN")}
                  </dd>
                </div>
                <div className="washi-spec-row">
                  <dt>Kết thúc dự kiến</dt>
                  <dd className="washi-mono">
                    {new Date(auction.endsAt).toLocaleString("vi-VN")}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Live Bid History */}
            <section className="washi-order-section-card" aria-labelledby="auction-bids-title">
              <div className="washi-order-section-head">
                <h2 id="auction-bids-title">
                  Nhật ký đặt giá trực tiếp ({bids.length} lượt hợp lệ)
                </h2>
                {trackAuction && !MOCK_MODE ? (
                  <span className="washi-micro-label" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                    <Clock3 size={12} aria-hidden="true" />
                    <span>Đồng bộ 5s</span>
                  </span>
                ) : null}
              </div>
              <div className="washi-order-section-body">
                {bids.length === 0 ? (
                  <p className="washi-body-sm" style={{ margin: 0 }}>
                    Chưa có lượt trả giá nào. Hãy đặt cọc tham gia để mở giá đầu tiên khi phiên đang diễn ra.
                  </p>
                ) : (
                  <div className="washi-bid-feed">
                    {bids.map((b, idx) => (
                      <div
                        key={b.id}
                        className={`washi-bid-row${idx === 0 ? " is-leading" : ""}`}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                          <strong style={{ color: idx === 0 ? "var(--washi-emerald)" : "var(--washi-ink)" }}>
                            {b.maskedBidderName}
                            {b.isOwnBid ? " (Bạn)" : ""}
                          </strong>
                          {idx === 0 && (
                            <span className="washi-badge washi-badge-success">Cao nhất</span>
                          )}
                          <span className="washi-body-sm washi-mono">
                            {new Date(b.bidAt).toLocaleTimeString("vi-VN")}
                          </span>
                        </div>
                        <strong
                          className="washi-mono"
                          style={{
                            color: idx === 0 ? "var(--washi-emerald)" : "var(--washi-ink)",
                            fontSize: 14,
                          }}
                        >
                          {money(b.amount)}
                        </strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* Right Column (5 cols): Sticky Bidding Console */}
          <aside className="washi-auction-console" aria-label="Bảng điều khiển đấu giá">
            <div className="washi-auction-console-head">
              <Badge value={auction.status} />
              <span className="washi-micro-label">Phiên #{auctionCode}</span>
            </div>

            {/* Countdown Box */}
            <div className="washi-auction-countdown-box">
              <span className="washi-micro-label">
                {auction.status === "SCHEDULED"
                  ? "MỞ PHIÊN SAU"
                  : auction.status === "LIVE"
                    ? "THỜI GIAN CÒN LẠI"
                    : "PHIÊN ĐÃ KẾT THÚC"}
              </span>
              <div className="washi-auction-countdown-value">
                {auction.status === "LIVE" || auction.status === "SCHEDULED" ? (
                  <Countdown
                    clockOffset={clockOffset}
                    end={Date.parse(
                      auction.status === "SCHEDULED" ? auction.opensAt : auction.endsAt,
                    )}
                  />
                ) : (
                  "Đã chốt"
                )}
              </div>
              {(auction.status === "LIVE" || auction.status === "SCHEDULED") && (
                <span className="washi-body-sm">
                  Nếu có lượt trả giá hợp lệ trong 10 phút cuối, phiên sẽ được gia hạn thêm 3 phút.
                </span>
              )}
            </div>

            {/* Price & Reserve Display */}
            <div className="washi-auction-price-box">
              <span className="washi-micro-label">
                {auction.status === "SOLD" ? "GIÁ CHỐT PHIÊN" : "GIÁ HIỆN TẠI"}
              </span>
              <div className="washi-auction-current-price">{money(currentPrice)}</div>
              <div className="washi-auction-price-meta">
                <span>Khởi điểm: {money(auction.startPrice)}</span>
                <span>Bước giá tối thiểu: {money(auction.minIncrement)}</span>
              </div>
              {reserveMet !== undefined && (
                <div style={{ marginTop: 4 }}>
                  <span className={`washi-badge ${reserveMet ? "washi-badge-success" : "washi-badge-gold"}`}>
                    {reserveMet
                      ? "✓ Đã đạt mức giá sàn bảo lưu"
                      : "Chưa đạt giá sàn bảo lưu"}
                  </span>
                </div>
              )}
            </div>

            {auction.status === "LIVE" && !biddingOpen && (
              <div className="washi-checkout-notice" role="status">
                Đã hết giờ trả giá. Đang chờ chốt kết quả từ máy chủ.
              </div>
            )}
            {refreshFailed && (
              <div className="washi-checkout-notice" role="status">
                Chưa cập nhật được giá mới. Torii sẽ tự động thử lại.
              </div>
            )}
            {errorMsg && (
              <div className="washi-checkout-error" role="alert">
                {errorMsg}
              </div>
            )}

            {/* Auth / Role / Bidding / Deposit / Buy Now / Winner Checkout */}
            {!u ? (
              <Link
                to={`/login?next=/auctions/${auction.id}`}
                className="washi-btn washi-btn-primary washi-btn-lg"
                style={{ width: "100%" }}
              >
                <span>Đăng nhập tài khoản Buyer để tham gia đấu giá</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            ) : !isBuyer ? (
              <div className="washi-notice-card">
                <strong>Chế độ quan sát ({mapRoleLabel(u.role)})</strong>
                <p>
                  Chỉ tài khoản Người mua (Buyer) mới có quyền đặt cọc và trả giá. Vai trò hiện tại ({mapRoleLabel(u.role)}) chỉ được phép quan sát phiên.
                </p>
              </div>
            ) : (
              <>
                <div className="washi-wallet-strip">
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <Wallet size={14} aria-hidden="true" />
                    <span>Số dư khả dụng trong ví:</span>
                  </span>
                  <strong className="washi-mono" style={{ color: "var(--washi-emerald)" }}>
                    {money(walletAvailable)}
                  </strong>
                </div>

                {auction.status === "SCHEDULED" && (
                  <div className="washi-notice-card">
                    <strong>Phiên đấu giá chưa mở</strong>
                    <p>
                      Phiên sẽ mở đặt giá vào lúc {new Date(auction.opensAt).toLocaleString("vi-VN")}. Bạn có thể chuẩn bị sẵn số dư ví và đọc quy chế đấu giá trước khi phiên bắt đầu.
                    </p>
                  </div>
                )}

                {biddingOpen && !auction.hasUserDeposited && (
                  <div className="washi-deposit-card">
                    <strong>
                      Đặt cọc tham gia đấu giá ({money(auction.requiredDeposit)})
                    </strong>
                    <p>
                      Để tham gia đấu giá, bạn cần đặt cọc 10% giá khởi điểm. Khoản tiền này được tạm khóa an toàn trong ví của bạn theo quy chế đấu giá và tự động hoàn 100% nếu bạn không thắng phiên.
                    </p>
                    {!acceptedRules && (
                      <Link
                        to="/auction-rules"
                        className="washi-checkout-manage-link"
                        style={{ whiteSpace: "normal" }}
                      >
                        Đọc và chấp thuận quy chế đấu giá hiện hành
                      </Link>
                    )}
                    {walletAvailable < auction.requiredDeposit && (
                      <p style={{ color: "var(--washi-vermilion)", fontWeight: 600 }}>
                        Số dư khả dụng hiện tại chưa đủ {money(auction.requiredDeposit)}. Vui lòng nạp thêm tại{" "}
                        <Link to="/wallet" className="text-button">
                          Ví Torii
                        </Link>.
                      </p>
                    )}
                    <button
                      type="button"
                      className="washi-btn washi-btn-primary washi-btn-md"
                      style={{ width: "100%" }}
                      disabled={working || !acceptedRules}
                      onClick={() => void handleLockDeposit()}
                    >
                      {working
                        ? "Đang xử lý..."
                        : `Khóa cọc ${money(auction.requiredDeposit)} & Tham gia`}
                    </button>
                  </div>
                )}

                {biddingOpen && auction.hasUserDeposited && (
                  <form onSubmit={handlePlaceBid} className="washi-bid-form">
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        fontSize: 13,
                        fontWeight: 600,
                        color: "var(--washi-emerald)",
                      }}
                    >
                      <CheckCircle2 size={16} aria-hidden="true" />
                      <span>Đã xác nhận tiền cọc tham gia phiên</span>
                    </div>

                    <div className="washi-field">
                      <label className="washi-label" htmlFor="auction-bid-amount">
                        Mức giá muốn trả (tối thiểu {money(minBid)})
                      </label>
                      <input
                        id="auction-bid-amount"
                        className="washi-bid-input"
                        type="number"
                        min={minBid}
                        step="any"
                        value={bidAmount || String(minBid)}
                        onChange={(e) => setBidAmount(e.target.value)}
                      />
                    </div>

                    {quickBids.length > 1 && (
                      <div className="washi-quick-bid-row" role="group" aria-label="Gợi ý mức giá hợp lệ">
                        {quickBids.map((amount) => (
                          <button
                            key={amount}
                            type="button"
                            className="washi-quick-bid-btn"
                            disabled={working || highestOwnBid}
                            onClick={() => setBidAmount(String(amount))}
                          >
                            {money(amount)}
                          </button>
                        ))}
                      </div>
                    )}

                    {highestOwnBid && (
                      <div className="washi-checkout-notice" role="status">
                        Bạn đang dẫn đầu. Có thể đặt giá tiếp khi người khác trả cao hơn.
                      </div>
                    )}

                    <button
                      type="submit"
                      className="washi-btn washi-btn-primary washi-btn-lg"
                      style={{ width: "100%" }}
                      disabled={working || highestOwnBid}
                    >
                      <Gavel size={16} aria-hidden="true" />
                      <span>{working ? "Đang gửi lượt trả giá..." : "Đặt giá ngay"}</span>
                    </button>
                  </form>
                )}

                {biddingOpen && auction.hasUserDeposited && auction.buyNowPrice && auction.buyNowPrice > 0 ? (
                  <button
                    type="button"
                    className="washi-buynow-btn"
                    disabled={working}
                    onClick={() => setBuyNowModal(true)}
                  >
                    Mua ngay với giá cố định {money(auction.buyNowPrice)}
                  </button>
                ) : null}

                {auction.status === "SOLD" && auction.isUserWinner && !auction.paid && (
                  <form onSubmit={handleWinnerCheckout} className="washi-winner-card">
                    <strong style={{ color: "var(--washi-emerald)" }}>
                      Chúc mừng bạn đã thắng phiên đấu giá!
                    </strong>
                    <p className="washi-body-sm" style={{ margin: 0, color: "var(--washi-ink)" }}>
                      Vui lòng hoàn tất tạo đơn thanh toán phần còn lại trong vòng 24 giờ.
                    </p>
                    <label className="washi-field">
                      <span className="washi-label">Họ và tên người nhận *</span>
                      <input
                        type="text"
                        required
                        aria-label="Người nhận"
                        placeholder="Nhập họ tên người nhận"
                        value={winName}
                        onChange={(e) => setWinName(e.target.value)}
                      />
                    </label>
                    <label className="washi-field">
                      <span className="washi-label">Số điện thoại liên hệ *</span>
                      <input
                        type="tel"
                        required
                        aria-label="Số điện thoại"
                        placeholder="VD: 0912345678"
                        value={winPhone}
                        onChange={(e) => setWinPhone(e.target.value)}
                      />
                    </label>
                    <label className="washi-field">
                      <span className="washi-label">Địa chỉ nhận hàng *</span>
                      <input
                        type="text"
                        required
                        aria-label="Địa chỉ nhận hàng"
                        placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành"
                        value={winAddress}
                        onChange={(e) => setWinAddress(e.target.value)}
                      />
                    </label>
                    <span className="washi-micro-label">Thanh toán trực tuyến qua cổng VNPAY</span>
                    <button
                      type="submit"
                      className="washi-btn washi-btn-primary washi-btn-md"
                      style={{ width: "100%" }}
                      disabled={working}
                    >
                      Tạo đơn thanh toán trúng đấu giá
                    </button>
                  </form>
                )}

                {auction.paid && (
                  <div className="washi-winner-card">
                    <strong style={{ color: "var(--washi-emerald)" }}>
                      Phiên đấu giá đã hoàn tất thanh toán
                    </strong>
                    <p className="washi-body-sm" style={{ margin: 0, color: "var(--washi-ink)" }}>
                      Xem tiến độ giao hàng trong mục{" "}
                      <Link to="/orders" className="text-button">
                        Đơn hàng của tôi
                      </Link>.
                    </p>
                  </div>
                )}
              </>
            )}

            <div className="washi-auction-trust-notes">
              <div className="washi-auction-trust-item">
                <ShieldCheck size={15} aria-hidden="true" style={{ color: "var(--washi-emerald)", flexShrink: 0, marginTop: 2 }} />
                <span>Mọi khoản đặt cọc và giao dịch được ghi nhận minh bạch trên hệ thống.</span>
              </div>
              <div className="washi-auction-trust-item">
                <LockKeyhole size={15} aria-hidden="true" style={{ color: "var(--washi-ink-secondary)", flexShrink: 0, marginTop: 2 }} />
                <span>Người bán bị khóa đặt giá trên chính sản phẩm ký gửi của mình.</span>
              </div>
            </div>
          </aside>
        </div>

        {buyNowModal && auction.buyNowPrice && (
          <Modal
            title="Xác nhận Mua Ngay (Buy Now)"
            onClose={() => setBuyNowModal(false)}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <p className="washi-body" style={{ margin: 0 }}>
                Bạn xác nhận mua ngay hiện vật <strong>{auction.productName}</strong> với giá cố định{" "}
                <strong className="washi-mono" style={{ color: "var(--washi-vermilion-hover)" }}>
                  {money(auction.buyNowPrice)}
                </strong>
                ? Phiên đấu giá sẽ kết thúc ngay lập tức.
              </p>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                <button
                  type="button"
                  className="washi-btn washi-btn-outline washi-btn-sm"
                  onClick={() => setBuyNowModal(false)}
                >
                  Hủy
                </button>
                <button
                  type="button"
                  className="washi-btn washi-btn-primary washi-btn-sm"
                  disabled={working}
                  onClick={() => void handleBuyNow()}
                >
                  Xác nhận Mua Ngay
                </button>
              </div>
            </div>
          </Modal>
        )}
      </main>
    </>
  );
}

export default AuctionDetailPage;
