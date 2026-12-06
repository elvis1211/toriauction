import { redirectToVnpay } from "./vnpayRedirect";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { ArrowUpRight, Check, CreditCard, Lock, MapPin, RefreshCw, ShieldCheck, Truck } from "lucide-react";
import { useLab, useUser } from "../../../lab/store";
import { money } from "../../../lab/ui";
import { orderApi, type ProviderStatusDTO } from "../../../services/api/orderApi";
import { cartApi } from "../../../services/api/cartApi";
import { sprintBApi } from "../../../services/api/sprintBApi";
import {
  isDefaultAddress,
  profileApi,
  type BuyerAddressDTO,
} from "../../../services/api/profileApi";
import { ApiError } from "../../../services/apiError";
import { USE_MOCK } from "../../../services/config";

export function CheckoutPage() {
  const { state, run, busy } = useLab();
  const u = useUser()!;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const directProductId = searchParams.get("productId");
  const requestedQty = Number(searchParams.get("qty") ?? 1);
  const directQty = Number.isSafeInteger(requestedQty) && requestedQty > 0 ? requestedQty : 1;
  const submitLock = useRef(false);
  const idempotencyKey = useRef<string>(crypto.randomUUID());
  const pendingCheckoutKey = u ? "torii.checkout." + u.id : null;

  const [savedAddresses, setSavedAddresses] = useState<BuyerAddressDTO[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [realItems, setRealItems] = useState<{ product: { id: string; name: string; price: number; sellerId: string; sellerName?: string }; quantity: number }[]>([]);
  const [sellerId, setSellerId] = useState("");
  const [cartError, setCartError] = useState(false);
  const [loadingCart, setLoadingCart] = useState(!USE_MOCK);
  const [submitting, setSubmitting] = useState(false);
  const [address, setAddress] = useState({
    recipient: u?.name || "",
    phone: "",
    address: "",
  });
  const [method, setMethod] = useState<"COD" | "VNPAY">("VNPAY");
  const [providerCheck, setProviderCheck] = useState(0);
  const [providerError, setProviderError] = useState(false);
  const [providerStatus, setProviderStatus] = useState<ProviderStatusDTO | null>(null);
  const [error, setError] = useState("");
  const [quoteRetry, setQuoteRetry] = useState(0);
  const [shippingQuote, setShippingQuote] = useState<{ key: string; fee?: number; error?: string }>();

  const applySavedAddress = (addr: BuyerAddressDTO) => {
    setSelectedAddressId(addr.id);
    setAddress({
      recipient: addr.recipientName,
      phone: addr.phone,
      address: [addr.streetAddress, addr.ward, addr.district, addr.province]
        .filter(Boolean)
        .join(", "),
    });
  };

  useEffect(() => {
    if (USE_MOCK) return;
    let active = true;
    setProviderStatus(null);
    setProviderError(false);
    void orderApi.getProviderStatus().then(({ data }) => {
      if (active) {
        setProviderStatus(data ?? null);
        setProviderError(!data);
      }
    }).catch(() => {
      if (active) setProviderError(true);
    });
    return () => { active = false; };
  }, [providerCheck]);

  useEffect(() => {
    if (USE_MOCK) return;
    let active = true;
    profileApi
      .getAddresses()
      .then((list) => {
        if (!active || !list.length) return;
        setSavedAddresses(list);
        const preferred = list.find(isDefaultAddress) || list[0];
        if (preferred) {
          applySavedAddress(preferred);
        }
      })
      .catch(() => {});

    setLoadingCart(true);
    setRealItems([]);
    setCartError(false);
    if (directProductId) {
      sprintBApi
        .getProductDetails(directProductId)
        .then((p) => {
          if (!active) return;
          setRealItems([
            {
              product: { id: p.id, name: p.name, price: Number(p.price), sellerId: p.sellerId },
              quantity: directQty,
            },
          ]);
        })
        .catch(() => { if (active) setCartError(true); })
        .finally(() => active && setLoadingCart(false));
    } else {
      cartApi
        .getCart()
        .then((res) => {
          if (!active) return;
          const items = res.data?.items || [];
          setRealItems(
            items.map((it) => ({
              product: { id: it.productId, name: it.productName, price: Number(it.price), sellerId: it.sellerId, sellerName: it.sellerName },
              quantity: it.quantity,
            }))
          );
        })
        .catch(() => { if (active) setCartError(true); })
        .finally(() => active && setLoadingCart(false));
    }
    return () => {
      active = false;
    };
  }, [directProductId, directQty]);

  useEffect(() => {
    if (USE_MOCK || !pendingCheckoutKey) return;
    const pendingKey = sessionStorage.getItem(pendingCheckoutKey);
    if (!pendingKey) return;
    idempotencyKey.current = pendingKey;
    let active = true;
    orderApi.findCheckout(pendingKey).then(({data}) => {
      if (!active || !data?.id) return;
      sessionStorage.removeItem(pendingCheckoutKey);
      navigate("/orders/" + data.id, {replace: true});
    }).catch(error => {
      if (active && (!(error instanceof ApiError) || error.status !== 404)) {
        setError("Chưa kiểm tra được lần đặt hàng trước. Hãy tải lại trang để xác minh.");
      }
    });
    return () => { active = false; };
  }, [navigate, pendingCheckoutKey]);

  const cart = state.carts[u?.id] ?? {};
  const mockEntries: [string, number][] = directProductId
    ? [[directProductId, directQty]]
    : Object.entries(cart);
  const mockItems = mockEntries
    .map(([id, q]) => {
      const p = state.products.find((prod) => prod.id === id);
      return p ? { product: p, quantity: q } : null;
    })
    .filter(item => item !== null);

  const sellers = [...new Set(realItems.map(item => item.product.sellerId))];
  const currentSeller = sellers.includes(sellerId) ? sellerId : sellers[0];
  const cartItems = USE_MOCK ? mockItems : realItems.filter(item => item.product.sellerId === currentSeller);
  const total = cartItems.reduce((acc, { product, quantity }) => acc + product.price * quantity, 0);
  const shippingRequired = !USE_MOCK && (providerStatus?.ghn.enabled === true || providerStatus?.ghn.configured === true);
  const selectedAddress = savedAddresses.find(item => item.id === selectedAddressId);
  const deliveryCodesReady = Boolean(selectedAddress?.ghnDistrictId && selectedAddress?.ghnWardCode);
  const shippingItems = useMemo(() => realItems.filter(item => item.product.sellerId === currentSeller)
    .map(item => ({ productId: item.product.id, quantity: item.quantity })), [realItems, currentSeller]);
  const quoteKey = JSON.stringify([selectedAddressId, shippingItems, quoteRetry]);
  const canQuote = shippingRequired && deliveryCodesReady && shippingItems.length > 0;
  const activeQuote = canQuote && shippingQuote?.key === quoteKey ? shippingQuote : undefined;
  const verifiedFee = activeQuote?.fee;

  useEffect(() => {
    if (!canQuote) return;
    let active = true;
    void orderApi.estimateShippingFee({ buyerAddressId: selectedAddressId, items: shippingItems })
      .then(({ data }) => {
        if (!active) return;
        const fee = data?.totalFee;
        if (!data?.configured || typeof fee !== "number" || !Number.isFinite(fee) || fee < 0) {
          setShippingQuote({ key: quoteKey, error: data?.message || "GHN chưa trả báo giá hợp lệ." });
        } else {
          setShippingQuote({ key: quoteKey, fee });
        }
      })
      .catch(err => {
        if (active) setShippingQuote({ key: quoteKey, error: err instanceof Error ? err.message : "Không lấy được phí GHN." });
      });
    return () => { active = false; };
  }, [canQuote, quoteKey, selectedAddressId, shippingItems]);

  const vnpayUnavailable = !USE_MOCK && method === "VNPAY" && providerStatus?.vnpay.configured !== true;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitLock.current || vnpayUnavailable || (shippingRequired && verifiedFee === undefined)) return;
    if (!address.recipient.trim() || !address.phone.trim() || !address.address.trim()) {
      setError("Vui lòng điền đầy đủ thông tin giao nhận hàng.");
      return;
    }

    submitLock.current = true;
    setSubmitting(true);
    setError("");
    try {
      if (!USE_MOCK) {
        if (cartItems.length === 0) {
          setError(loadingCart ? "Đang tải giỏ hàng..." : "Giỏ hàng của bạn đang trống.");
          setSubmitting(false);
          return;
        }
        const previousKey = pendingCheckoutKey ? sessionStorage.getItem(pendingCheckoutKey) : null;
        if (previousKey) {
          const previous = await orderApi.findCheckout(previousKey).catch(error => {
            if (error instanceof ApiError && error.status === 404) return null;
            throw error;
          });
          if (previous?.data?.id) {
            if (pendingCheckoutKey) sessionStorage.removeItem(pendingCheckoutKey);
            navigate("/orders/" + previous.data.id, {replace: true});
            return;
          }
        }
        const key = previousKey ?? idempotencyKey.current;
        if (pendingCheckoutKey) sessionStorage.setItem(pendingCheckoutKey, key);
        const res = await orderApi.buyerCheckout({
          fromCart: !directProductId,
          items: cartItems.map(item => ({productId: item.product.id, quantity: item.quantity})),
          recipientName: address.recipient.trim(),
          recipientPhone: address.phone.trim(),
          recipientAddress: address.address.trim(),
          shippingAddress: address.address.trim(),
          method,
          paymentMethod: method,
          idempotencyKey: key,
          buyerAddressId: shippingRequired ? selectedAddressId : undefined,
          expectedShippingFee: shippingRequired ? verifiedFee : undefined,
        });
        const realOrderId = res.data?.id;
        if (!realOrderId) {
          throw new Error("Không nhận được mã đơn hàng từ máy chủ.");
        }
        if (pendingCheckoutKey) sessionStorage.removeItem(pendingCheckoutKey);
        void run({ type: "tick" }).catch(() => {});
        if (method === "VNPAY") {
          try {
            await redirectToVnpay(realOrderId);
          } catch (paymentError) {
            const message = paymentError instanceof Error ? paymentError.message : "Không mở được VNPAY Sandbox.";
            navigate("/orders/" + realOrderId, { replace: true, state: { paymentInitError: message } });
          }
        } else {
          navigate("/orders/" + realOrderId);
        }
      } else {
        const orderId = await run({
          type: "checkout",
          ...address,
          method,
          key: idempotencyKey.current,
          directItem: directProductId ? { product: directProductId, quantity: directQty } : undefined,
        });
        navigate(`/orders/${orderId}`);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status >= 400 && err.status < 500
          && err.status !== 401 && err.status !== 403 && err.status !== 408 && pendingCheckoutKey) {
        sessionStorage.removeItem(pendingCheckoutKey);
        idempotencyKey.current = crypto.randomUUID();
      }
      setError(err instanceof ApiError && err.status === 0
        ? "Mất kết nối khi xác nhận đơn. Tải lại trang để kiểm tra đơn đã được tạo hay chưa."
        : (err instanceof Error ? err.message : "") || "Không thể khởi tạo đơn hàng. Vui lòng thử lại.");
      if (shippingRequired && err instanceof ApiError && err.status === 409) setQuoteRetry(n => n + 1);
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };

  const ghnStatusLabel =
    verifiedFee !== undefined
      ? money(verifiedFee)
      : !shippingRequired
        ? "Chưa có báo giá GHN"
        : !deliveryCodesReady
          ? "Chọn địa chỉ có mã GHN"
          : activeQuote?.error
            ? "Chưa có báo giá"
            : "Đang tính phí…";

  return (
    <>
      <div className="washi-stepper-bar">
        <div className="washi-stepper-inner">
          <span className="washi-micro-label">THANH TOÁN &amp; VẬN CHUYỂN</span>
          <ol className="washi-stepper-list" aria-label="Tiến trình đặt hàng">
            <li>
              <Link to="/cart" className="washi-step-item is-done">
                <span className="washi-step-badge" aria-hidden="true">
                  <Check size={13} />
                </span>
                <span>1. Giỏ hàng</span>
              </Link>
            </li>
            <li className="washi-step-divider" aria-hidden="true" />
            <li>
              <span className="washi-step-item is-active" aria-current="step">
                <span className="washi-step-badge">2</span>
                <span>2. Giao nhận &amp; Thanh toán</span>
              </span>
            </li>
            <li className="washi-step-divider" aria-hidden="true" />
            <li>
              <span className="washi-step-item is-upcoming">
                <span className="washi-step-badge">3</span>
                <span>3. Xác nhận</span>
              </span>
            </li>
          </ol>
          <span className="washi-micro-label" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <Lock size={12} aria-hidden="true" />
            <span>Bảo vệ đơn hàng 7 ngày</span>
          </span>
        </div>
      </div>

      <main className="washi-page">
        <header className="washi-checkout-header">
          <h1 className="washi-h1">Xác nhận đơn hàng &amp; Vận chuyển</h1>
          <p className="washi-body" style={{ margin: "6px 0 0" }}>
            Kiểm tra thông tin nhận hàng, báo giá vận chuyển GHN và chọn phương thức thanh toán phù hợp.
          </p>
        </header>

        {cartError && (
          <div className="washi-checkout-error" role="alert" style={{ marginBottom: 16 }}>
            Không tải được sản phẩm. Vui lòng tải lại trang.
          </div>
        )}

        {!USE_MOCK && sellers.length > 1 && (
          <div className="washi-seller-split-card">
            <div className="washi-checkout-field">
              <label htmlFor="checkout-seller-select">Chọn người bán để thanh toán riêng</label>
              <select
                id="checkout-seller-select"
                value={currentSeller}
                onChange={(event) => {
                  setSellerId(event.target.value);
                  idempotencyKey.current = crypto.randomUUID();
                }}
              >
                {sellers.map((id) => (
                  <option value={id} key={id}>
                    {realItems.find((item) => item.product.sellerId === id)?.product.sellerName || id}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="washi-checkout-grid">
          {/* Left Column: 01 Address, 02 Shipping (GHN), 03 Payment */}
          <div className="washi-checkout-forms">
            {/* Block 01: Delivery Address */}
            <section className="washi-checkout-block" aria-labelledby="checkout-block-address">
              <div className="washi-checkout-block-head">
                <div className="washi-checkout-block-title-wrap">
                  <span className="washi-checkout-step-num" aria-hidden="true">01</span>
                  <div>
                    <h2 id="checkout-block-address" className="washi-checkout-block-title">
                      Thông tin người nhận &amp; Địa chỉ giao hàng
                    </h2>
                    <p className="washi-checkout-block-sub">ĐỊA CHỈ TIẾP NHẬN ĐƠN HÀNG</p>
                  </div>
                </div>
                <Link to="/account/profile?tab=addresses" className="washi-checkout-manage-link">
                  <MapPin size={14} aria-hidden="true" />
                  <span>Quản lý sổ địa chỉ</span>
                </Link>
              </div>

              {savedAddresses.length > 0 && (
                <div className="washi-checkout-field">
                  <label htmlFor="saved-address-select">Chọn nhanh từ sổ địa chỉ đã lưu</label>
                  <select
                    id="saved-address-select"
                    value={selectedAddressId}
                    onChange={(e) => {
                      const found = savedAddresses.find((a) => a.id === e.target.value);
                      if (found) applySavedAddress(found);
                    }}
                  >
                    {savedAddresses.map((addr) => (
                      <option key={addr.id} value={addr.id}>
                        {isDefaultAddress(addr) ? "[Mặc định] " : ""}
                        {addr.recipientName} ({addr.phone}) — {addr.streetAddress}, {addr.ward}, {addr.district}, {addr.province}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {selectedAddress && (
                <div className="washi-saved-addr-preview">
                  <div className="washi-saved-addr-top">
                    <strong style={{ color: "var(--washi-ink)", fontSize: 15 }}>
                      {selectedAddress.recipientName}
                    </strong>
                    <span className="washi-badge washi-badge-neutral">{selectedAddress.phone}</span>
                    {isDefaultAddress(selectedAddress) && (
                      <span className="washi-badge washi-badge-gold">Mặc định</span>
                    )}
                    {shippingRequired && (
                      <span className={`washi-badge ${deliveryCodesReady ? "washi-badge-success" : "washi-badge-warning"}`}>
                        {deliveryCodesReady ? "Đủ mã GHN" : "Thiếu mã GHN"}
                      </span>
                    )}
                  </div>
                  <span className="washi-body-sm" style={{ color: "var(--washi-ink)" }}>
                    {[selectedAddress.streetAddress, selectedAddress.ward, selectedAddress.district, selectedAddress.province]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                </div>
              )}

              <div className="washi-checkout-form-grid">
                <div className="washi-checkout-field">
                  <label htmlFor="recipient">Họ và tên người nhận *</label>
                  <input
                    id="recipient"
                    type="text"
                    readOnly={shippingRequired}
                    required
                    value={address.recipient}
                    onChange={(e) => setAddress({ ...address, recipient: e.target.value })}
                  />
                </div>

                <div className="washi-checkout-field">
                  <label htmlFor="recipient-phone">Số điện thoại liên hệ *</label>
                  <input
                    id="recipient-phone"
                    type="tel"
                    readOnly={shippingRequired}
                    required
                    pattern="0[0-9]{9}"
                    placeholder="0912345678"
                    value={address.phone}
                    onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                  />
                </div>

                <div className="washi-checkout-field washi-checkout-field-full">
                  <label htmlFor="recipient-address">
                    Địa chỉ chi tiết (Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành) *
                  </label>
                  <textarea
                    id="recipient-address"
                    readOnly={shippingRequired}
                    rows={3}
                    required
                    placeholder="Ví dụ: 123 Phố Huế, Phường Hàng Bài, Quận Hoàn Kiếm, Hà Nội"
                    value={address.address}
                    onChange={(e) => setAddress({ ...address, address: e.target.value })}
                  />
                </div>
              </div>

              {shippingRequired && (
                <p className="washi-body-sm" style={{ margin: 0 }}>
                  Địa chỉ được đồng bộ từ sổ địa chỉ có mã tỉnh/quận/phường GHN để tính báo giá chính xác. Để chỉnh sửa, hãy cập nhật tại{" "}
                  <Link to="/account/profile?tab=addresses" className="text-button">
                    Sổ địa chỉ
                  </Link>.
                </p>
              )}
            </section>

            {/* Block 02: GHN Shipping Method */}
            <section className="washi-checkout-block" aria-labelledby="checkout-block-shipping">
              <div className="washi-checkout-block-head">
                <div className="washi-checkout-block-title-wrap">
                  <span className="washi-checkout-step-num" aria-hidden="true">02</span>
                  <div>
                    <h2 id="checkout-block-shipping" className="washi-checkout-block-title">
                      Phương thức vận chuyển
                    </h2>
                    <p className="washi-checkout-block-sub">ĐƠN VỊ VẬN CHUYỂN ĐỐI TÁC GHN</p>
                  </div>
                </div>
              </div>

              <div className="washi-ghn-box">
                <div className="washi-ghn-row">
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                    <Truck size={18} aria-hidden="true" style={{ color: "var(--washi-vermilion)", marginTop: 2, flexShrink: 0 }} />
                    <div>
                      <strong style={{ color: "var(--washi-ink)", display: "block", fontSize: 15 }}>
                        Giao Hàng Nhanh (GHN)
                      </strong>
                      <span className="washi-body-sm">
                        Báo giá phí vận chuyển được tính trực tiếp theo địa chỉ nhận hàng; vận đơn chỉ được tạo sau khi người bán xác nhận đơn.
                      </span>
                    </div>
                  </div>
                  <span
                    aria-live="polite"
                    className={`washi-ghn-fee ${verifiedFee !== undefined ? "is-ready" : "is-pending"}`}
                  >
                    {ghnStatusLabel}
                  </span>
                </div>

                {shippingRequired && !deliveryCodesReady && (
                  <div className="washi-checkout-notice">
                    <span>Địa chỉ hiện tại chưa có đủ mã quận/huyện và phường/xã GHN để lấy báo giá.</span>
                    <Link to="/account/profile?tab=addresses" className="washi-checkout-manage-link">
                      Thêm hoặc cập nhật địa chỉ từ danh mục GHN
                    </Link>
                  </div>
                )}

                {activeQuote?.error && (
                  <div className="washi-checkout-error" role="alert" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                    <span>{activeQuote.error}</span>
                    <button
                      type="button"
                      className="washi-btn washi-btn-outline washi-btn-sm"
                      onClick={() => setQuoteRetry((n) => n + 1)}
                    >
                      <RefreshCw size={13} aria-hidden="true" /> Thử tính lại
                    </button>
                  </div>
                )}
              </div>
            </section>

            {/* Block 03: Payment Method */}
            <section className="washi-checkout-block" aria-labelledby="checkout-block-payment">
              <div className="washi-checkout-block-head">
                <div className="washi-checkout-block-title-wrap">
                  <span className="washi-checkout-step-num" aria-hidden="true">03</span>
                  <div>
                    <h2 id="checkout-block-payment" className="washi-checkout-block-title">
                      Phương thức thanh toán
                    </h2>
                    <p className="washi-checkout-block-sub">VNPAY HOẶC THANH TOÁN KHI NHẬN HÀNG (COD)</p>
                  </div>
                </div>
              </div>

              <div className="washi-payment-grid">
                <button
                  type="button"
                  className="washi-payment-option"
                  aria-pressed={method === "VNPAY"}
                  onClick={() => setMethod("VNPAY")}
                >
                  <div className="washi-payment-option-head">
                    <CreditCard size={18} aria-hidden="true" style={{ color: "var(--washi-vermilion)" }} />
                    <span>VNPAY Sandbox</span>
                  </div>
                  <span className="washi-payment-option-desc">
                    {providerStatus && !providerStatus.vnpay.configured
                      ? "Cổng VNPAY Sandbox chưa được cấu hình đầy đủ trên máy chủ."
                      : "Giữ hàng 15 phút. Thanh toán trực tuyến qua cổng VNPAY."}
                  </span>
                </button>

                <button
                  type="button"
                  className="washi-payment-option"
                  aria-pressed={method === "COD"}
                  onClick={() => setMethod("COD")}
                >
                  <div className="washi-payment-option-head">
                    <ShieldCheck size={18} aria-hidden="true" style={{ color: "var(--washi-emerald)" }} />
                    <span>Thanh toán khi nhận (COD)</span>
                  </div>
                  <span className="washi-payment-option-desc">
                    Kiểm tra kiện hàng khi nhận và thanh toán tiền mặt trực tiếp cho đơn vị vận chuyển.
                  </span>
                </button>
              </div>

              {vnpayUnavailable && (
                <div role="status" className="washi-checkout-notice">
                  <p style={{ margin: 0 }}>
                    {providerError
                      ? "Chưa kiểm tra được kết nối VNPAY."
                      : !providerStatus
                        ? "Đang kiểm tra cấu hình VNPAY Sandbox…"
                        : providerStatus.vnpay.ipnUrlConfigured === false
                          ? "Máy chủ chưa cấu hình IPN HTTPS để nhận xác nhận thanh toán từ VNPAY."
                          : "Máy chủ chưa cấu hình đầy đủ VNPAY Sandbox."}
                  </p>
                  {(providerStatus || providerError) && (
                    <button
                      type="button"
                      className="washi-btn washi-btn-outline washi-btn-sm"
                      style={{ width: "fit-content" }}
                      onClick={() => setProviderCheck((n) => n + 1)}
                    >
                      <RefreshCw size={13} aria-hidden="true" /> Kiểm tra lại kết nối
                    </button>
                  )}
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Sticky Order Summary */}
          <aside className="washi-checkout-summary" aria-label="Tóm tắt đơn hàng">
            <div className="washi-checkout-summary-head">
              <h2>Đơn hàng ({cartItems.length} món)</h2>
            </div>
            <div className="washi-checkout-summary-body">
              <div className="washi-checkout-items-list">
                {cartItems.map(({ product, quantity }) => (
                  <div key={product.id} className="washi-checkout-item-row">
                    <span className="washi-checkout-item-name">
                      {product.name} × {quantity}
                    </span>
                    <span className="washi-checkout-item-price">
                      {money(product.price * quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="washi-cart-summary-row">
                <span>Tạm tính</span>
                <strong className="washi-mono" style={{ color: "var(--washi-ink)" }}>
                  {money(total)}
                </strong>
              </div>

              <div className="washi-cart-summary-row">
                <span>Vận chuyển (GHN)</span>
                <span
                  aria-live="polite"
                  className={`washi-ghn-fee ${verifiedFee !== undefined ? "is-ready" : "is-pending"}`}
                  style={{ fontSize: 13 }}
                >
                  {ghnStatusLabel}
                </span>
              </div>

              <div className="washi-cart-summary-total">
                <span className="washi-cart-summary-total-label">Tổng cộng</span>
                <strong className="washi-cart-summary-total-value">
                  {shippingRequired && verifiedFee === undefined
                    ? "Chờ phí giao hàng"
                    : money(total + (verifiedFee ?? 0))}
                </strong>
              </div>

              {error && (
                <div role="alert" className="washi-checkout-error">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="washi-btn washi-btn-primary washi-btn-lg"
                style={{ width: "100%" }}
                disabled={submitting || busy || total <= 0 || vnpayUnavailable || (shippingRequired && verifiedFee === undefined)}
              >
                <span>
                  {submitting || busy
                    ? "Đang xử lý đơn…"
                    : !USE_MOCK && method === "VNPAY"
                      ? "Đặt hàng và chuyển sang VNPAY"
                      : "Xác nhận đặt hàng ngay"}
                </span>
                {!submitting && !busy && <ArrowUpRight size={17} aria-hidden="true" />}
              </button>
            </div>
          </aside>
        </form>
      </main>
    </>
  );
}

export default CheckoutPage;
