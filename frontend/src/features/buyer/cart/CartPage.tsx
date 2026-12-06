import { useState, useEffect, useCallback, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, Info, RefreshCw, Trash2 } from "lucide-react";
import { useLab, useUser } from "../../../lab/store";
import { Empty, money } from "../../../lab/ui";
import { ProductImage } from "../../../components/common/ProductImage";
import { available } from "../../../lab/domain";
import { cartApi, type CartResponseDTO } from "../../../services/api/cartApi";
import { USE_MOCK } from "../../../services/config";

export function CartPage() {
  const { state, run, busy } = useLab();
  const u = useUser()!;
  const navigate = useNavigate();

  // Real Mode Cart state
  const [realCart, setRealCart] = useState<CartResponseDTO | null>(null);
  const [loading, setLoading] = useState(!USE_MOCK);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);

  const fetchRealCart = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    try {
      const res = await cartApi.getCart();
      if (!res.success || !res.data || !Array.isArray(res.data.items)) throw new Error(res.message);
      setRealCart(res.data);
      setError("");
    } catch {
      setError("Không thể tải giỏ hàng. Vui lòng thử lại.");
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!USE_MOCK) {
      void fetchRealCart();
    }
  }, [fetchRealCart]);

  // Mock Mode Cart computation
  const cartEntries = Object.entries(state.carts[u?.id] ?? {});
  const mockItems = cartEntries
    .map(([id, q]) => {
      const p = state.products.find((prod) => prod.id === id);
      if (!p) return null;
      const isPausedOrUnapproved = p.paused || p.moderation !== "APPROVED";
      const isOutOfStock = available(p) < q;
      const isOwnItem = p.seller === u?.id;
      return {
        id: p.id,
        name: p.name,
        price: p.price,
        image: p.image,
        category: p.category,
        q,
        available: available(p),
        isPausedOrUnapproved,
        isOutOfStock,
        isOwnItem,
        invalid: isPausedOrUnapproved || isOutOfStock || isOwnItem,
        valMsg: isOwnItem
          ? "Không thể tự mua vật phẩm của chính mình"
          : isPausedOrUnapproved
          ? "Vật phẩm đang tạm dừng bán"
          : isOutOfStock
          ? `Chỉ còn ${available(p)} sản phẩm khả dụng`
          : undefined,
      };
    })
    .filter(Boolean) as {
    id: string;
    name: string;
    price: number;
    image: string;
    category?: string;
    q: number;
    available: number;
    isPausedOrUnapproved: boolean;
    isOutOfStock: boolean;
    isOwnItem: boolean;
    invalid: boolean;
    valMsg?: string;
  }[];

  // Unified items
  const items = USE_MOCK ? mockItems
    : (realCart?.items ?? []).map((i) => ({
        id: i.productId,
        name: i.productName,
        price: i.price,
        image: i.imageUrl,
        category: "Sản phẩm Torii",
        q: i.quantity,
        available: i.availableStock,
        isPausedOrUnapproved: !i.valid && i.validationMessage?.includes("tạm dừng"),
        isOutOfStock: !i.valid && i.validationMessage?.includes("khả dụng"),
        isOwnItem: !i.valid && i.validationMessage?.includes("chính mình"),
        invalid: !i.valid,
        valMsg: i.validationMessage || undefined,
      }));

  const hasInvalidItem = USE_MOCK ? mockItems.some((i) => i.invalid) : Boolean(realCart?.hasInvalidItems);
  const total = USE_MOCK ? mockItems.reduce((n, { price, q }) => n + price * q, 0) : realCart?.totalAmount ?? 0;
  const controlsDisabled = busy || updating || Boolean(error);

  const mutateCart = async (mutation: () => ReturnType<typeof cartApi.getCart>, failure: string) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setUpdating(true);
    try {
      const res = await mutation();
      if (!res.success || !res.data || !Array.isArray(res.data.items)) throw new Error(res.message);
      setRealCart(res.data);
      setError("");
      void run({ type: "tick" }).catch(() => {});
    } catch {
      setError(failure);
    } finally {
      inFlight.current = false;
      setUpdating(false);
    }
  };

  const handleUpdateQty = async (productId: string, nextQ: number) => {
    if (!USE_MOCK) {
      await mutateCart(() => cartApi.updateQuantity(productId, nextQ), "Không thể cập nhật số lượng. Hãy tải lại giỏ hàng rồi thử lại.");
    } else {
      void run({ type: "cart", product: productId, quantity: nextQ }).catch(() => {});
    }
  };

  const handleRemove = async (productId: string) => {
    if (!USE_MOCK) {
      await mutateCart(() => cartApi.removeFromCart(productId), "Không thể xóa vật phẩm. Hãy tải lại giỏ hàng rồi thử lại.");
    } else {
      void run({ type: "cart", product: productId, quantity: 0 }).catch(() => {});
    }
  };

  if (loading) {
    return (
      <main className="washi-page">
        <div className="washi-state-panel" role="status">
          <p className="washi-body" style={{ margin: 0 }}>Đang tải giỏ hàng…</p>
        </div>
      </main>
    );
  }

  return (
    <main className="washi-page">
      <header className="washi-cart-header">
        <nav className="washi-breadcrumbs" aria-label="Đường dẫn">
          <Link to="/products">MARKETPLACE</Link>
          <span className="washi-breadcrumbs-sep" aria-hidden="true">/</span>
          <span className="washi-breadcrumbs-current">GIỎ HÀNG</span>
        </nav>
        <div className="washi-cart-title-row">
          <h1 className="washi-h1">Giỏ hàng mua sắm</h1>
          {USE_MOCK || realCart ? (
            <span className="washi-cart-count-label">
              ({String(items.length).padStart(2, "0")} sản phẩm)
            </span>
          ) : null}
        </div>
      </header>

      {error && (
        <div className="washi-cart-alert" role="alert" style={{ marginBottom: 20 }}>
          <span>{error}</span>
          <button
            className="washi-btn washi-btn-outline washi-btn-sm"
            type="button"
            onClick={() => void fetchRealCart()}
          >
            <RefreshCw size={14} aria-hidden="true" /> Thử lại
          </button>
        </div>
      )}

      {(USE_MOCK || realCart) && (items.length === 0 ? (
        <div className="washi-state-panel">
          <Empty
            title="Giỏ hàng trống"
            description="Bạn chưa chọn sản phẩm nào. Khám phá ngay các sản phẩm đang mở bán trên Torii."
            to="/products"
            label="Khám phá sản phẩm"
          />
        </div>
      ) : (
        <div className="washi-cart-grid">
          {/* Left Column: Cart Items */}
          <section className="washi-cart-items-col" aria-label="Danh sách sản phẩm trong giỏ">
            {hasInvalidItem && (
              <div className="washi-cart-alert" role="alert">
                <span>
                  Một số vật phẩm trong giỏ đã tạm dừng bán hoặc không đủ tồn kho khả dụng. Vui lòng cập nhật số lượng hoặc xóa vật phẩm trước khi tiếp tục.
                </span>
              </div>
            )}

            <div className="washi-cart-table-head" aria-hidden="true">
              <span style={{ gridColumn: "1 / span 5" }}>SẢN PHẨM</span>
              <span style={{ gridColumn: "6 / span 2", textAlign: "right" }}>ĐƠN GIÁ</span>
              <span style={{ gridColumn: "8 / span 3", textAlign: "center" }}>SỐ LƯỢNG</span>
              <span style={{ gridColumn: "11 / span 2", textAlign: "right" }}>TẠM TÍNH</span>
            </div>

            {items.map((item) => {
              const maxQty = Math.max(1, item.available);
              const qtyDisabled = controlsDisabled || item.invalid || item.available <= 0;
              return (
                <article
                  key={item.id}
                  className={`washi-cart-item-card${item.invalid ? " is-invalid" : ""}`}
                >
                  <div className="washi-cart-item-main">
                    <Link
                      to={`/products/${item.id}`}
                      className="washi-cart-thumb"
                      aria-hidden="true"
                      tabIndex={-1}
                    >
                      <ProductImage src={item.image} alt="" />
                    </Link>
                    <div className="washi-cart-item-meta">
                      {item.category ? (
                        <span className="washi-cart-item-cat">{item.category}</span>
                      ) : null}
                      <h2 className="washi-cart-item-name">
                        <Link to={`/products/${item.id}`}>{item.name}</Link>
                      </h2>
                      <span className="washi-body-sm washi-tabular">
                        Khả dụng: {item.available} sản phẩm
                      </span>
                      {item.valMsg ? (
                        <p className="washi-cart-item-warn" role="alert">
                          {item.valMsg}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="washi-cart-col-price">
                    <span className="washi-cart-mobile-label washi-micro-label" style={{ marginRight: 8 }}>
                      Đơn giá:
                    </span>
                    <span className="washi-cart-item-price">{money(item.price)}</span>
                  </div>

                  <div className="washi-cart-col-qty">
                    <div className="washi-qty-stepper">
                      <button
                        type="button"
                        className="washi-qty-btn"
                        aria-label={`Giảm số lượng ${item.name}`}
                        disabled={qtyDisabled || item.q <= 1}
                        onClick={() => void handleUpdateQty(item.id, Math.max(1, item.q - 1))}
                      >
                        −
                      </button>
                      <input
                        type="number"
                        aria-label={`Số lượng ${item.name}`}
                        min="1"
                        max={maxQty}
                        value={item.q}
                        disabled={qtyDisabled}
                        onChange={(e) => {
                          const parsed = Math.floor(Number(e.target.value));
                          const nextQ = Math.min(maxQty, Math.max(1, Number.isFinite(parsed) ? parsed : 1));
                          void handleUpdateQty(item.id, nextQ);
                        }}
                      />
                      <button
                        type="button"
                        className="washi-qty-btn"
                        aria-label={`Tăng số lượng ${item.name}`}
                        disabled={qtyDisabled || item.q >= maxQty}
                        onClick={() => void handleUpdateQty(item.id, Math.min(maxQty, item.q + 1))}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="washi-cart-col-sub">
                    <span className="washi-cart-item-subtotal">
                      {money(item.price * item.q)}
                    </span>
                    <button
                      type="button"
                      className="washi-cart-remove-btn"
                      onClick={() => void handleRemove(item.id)}
                      disabled={controlsDisabled}
                      title="Xóa khỏi giỏ"
                      aria-label={`Xóa ${item.name} khỏi giỏ hàng`}
                    >
                      <Trash2 size={13} aria-hidden="true" />
                      <span>Xóa</span>
                    </button>
                  </div>
                </article>
              );
            })}

            <div className="washi-cart-note-card">
              <Info size={16} aria-hidden="true" style={{ color: "var(--washi-vermilion)", flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Lưu ý đơn hàng</strong>
                <span>
                  Sản phẩm trong giỏ hàng được đối chiếu theo tồn kho khả dụng thực tế của người bán. Phí vận chuyển GHN được tính chính xác theo địa chỉ nhận hàng ở bước thanh toán.
                </span>
              </div>
            </div>
          </section>

          {/* Right Column: Order Summary */}
          <aside className="washi-cart-summary" aria-label="Tóm tắt đơn hàng">
            <div className="washi-cart-summary-head">
              <h2>Tóm tắt đơn hàng</h2>
            </div>
            <div className="washi-cart-summary-body">
              <div className="washi-cart-summary-row">
                <span>Tạm tính ({items.length} món)</span>
                <strong className="washi-mono" style={{ color: "var(--washi-ink)" }}>
                  {money(total)}
                </strong>
              </div>
              <div className="washi-cart-summary-row">
                <span>Phí vận chuyển</span>
                <span style={{ textAlign: "right" }}>Tính theo địa chỉ khi thanh toán</span>
              </div>

              <div className="washi-cart-summary-total">
                <span className="washi-cart-summary-total-label">Tổng tạm tính</span>
                <strong className="washi-cart-summary-total-value">{money(total)}</strong>
              </div>

              <button
                type="button"
                className="washi-btn washi-btn-primary washi-btn-lg"
                style={{ width: "100%" }}
                disabled={hasInvalidItem || controlsDisabled || items.length === 0}
                onClick={() => navigate("/checkout")}
              >
                <span>Tiến hành đặt hàng</span>
                <ArrowUpRight size={17} aria-hidden="true" />
              </button>

              <Link
                to="/products"
                className="washi-btn washi-btn-outline washi-btn-md"
                style={{ width: "100%" }}
              >
                Tiếp tục khám phá sản phẩm
              </Link>
            </div>
          </aside>
        </div>
      ))}
    </main>
  );
}

export default CartPage;
