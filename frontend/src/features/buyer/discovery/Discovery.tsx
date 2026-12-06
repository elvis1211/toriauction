import "./catalog.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createSearchParams,
  Link,
  useParams,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  ArrowUpRight,
  Search,
  SlidersHorizontal,
  X,
  Check,
  Truck,
  RotateCcw,
  Store,
  Gavel,
  RefreshCw,
} from "lucide-react";
import { useLab, useUser } from "../../../lab/store";
import { ProductCard, Empty, money, Badge } from "../../../lab/ui";
import { auctionPrice, available, type Auction, type Product } from "../../../lab/domain";
import { ProductImage } from "../../../components/common/ProductImage";
import { cartApi } from "../../../services/api/cartApi";
import { sprintBApi, type ProductResponseDTO } from "../../../services/api/sprintBApi";
import { auctionApi } from "../../../services/api/auctionApi";
import { USE_MOCK } from "../../../services/config";
import { mapConditionLabel, mapModerationStatus } from "../../../shared/presentation/statusMapper";
function mapDtoToProduct(dto: ProductResponseDTO): Product {
  const imgs = Array.isArray(dto.images) && dto.images.length > 0
    ? dto.images
    : dto.imageUrl
      ? [dto.imageUrl]
      : [];
  return {
    id: dto.id,
    seller: dto.sellerId,
    sellerName: dto.sellerName,
    sellerShopName: dto.sellerShopName,
    sellerScore: dto.sellerScore,
    name: dto.name,
    category: dto.categoryName || "Khác",
    description: dto.description || "",
    condition: dto.condition || "NEW",
    brand: dto.brand,
    serial: dto.serial,
    custody: dto.custody as Product["custody"],
    custodyStatus: dto.custodyStatus as Product["custodyStatus"],
    image: imgs[0] || "",
    images: imgs,
    price: Number(dto.price ?? 0),
    stock: Number(dto.stock ?? 1),
    reserved: Number(dto.reserved ?? 0),
    allocated: Number(dto.allocated ?? 0),
    sold: Number(dto.sold ?? 0),
    kind: dto.kind,
    moderation: dto.moderation,
    paused: Boolean(dto.paused),
    note: dto.rejectionNote,
  };
}

export function Catalog({ auctions = false }: { auctions?: boolean }) {
  const { state } = useLab(),
    [params, setParams] = useSearchParams();
  const [liveAuctions, setLiveAuctions] = useState<Auction[]>([]);
  const [extraProducts, setExtraProducts] = useState<Record<string, Product>>({});
  const [catalogProducts, setCatalogProducts] = useState<Product[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(!USE_MOCK);
  const [catalogError, setCatalogError] = useState(false);
  const [catalogRetry, setCatalogRetry] = useState(0);
  const [desktopFilters, setDesktopFilters] = useState(() => window.matchMedia("(min-width: 768px)").matches);
  const [mobileFilters, setMobileFilters] = useState(false);
  const filterTrigger = useRef<HTMLButtonElement>(null);
  const filterDrawer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const query = window.matchMedia("(min-width: 768px)");
    const update = () => setDesktopFilters(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const q = params.get("q") ?? "",
    sort = params.get("sort") ?? "default",
    category = params.get("category") ?? "Tất cả",
    status = params.get("status") ?? "ALL",
    condition = params.get("condition") ?? "ALL",
    minPriceParam = params.get("minPrice") ?? "",
    maxPriceParam = params.get("maxPrice") ?? "";
  const page = Math.max(1, Number(params.get("page") ?? "1") || 1);
  const pageSize = 12;

  useEffect(() => {
    if (USE_MOCK) return;
    let active = true;
    setLoadingCatalog(true);
    setCatalogError(false);
    if (!auctions) {
      async function fetchMarketplace() {
        const products = new Map<string, Product>();
        const pageSize = 100;
        for (let page = 0; active; page++) {
          const rows = await sprintBApi.getPublicProducts(undefined, page, pageSize);
          if (!active) return;
          const size = products.size;
          rows.forEach(row => products.set(row.id, mapDtoToProduct(row)));
          if (rows.length < pageSize || products.size === size) break;
        }
        if (active) setCatalogProducts([...products.values()]);
      }
      void fetchMarketplace().catch(() => { if (active) setCatalogError(true); })
        .finally(() => { if (active) setLoadingCatalog(false); });
      return () => { active = false; };
    }
    auctionApi
      .getAuctions()
      .then(async (list) => {
        if (!active) return;
        const mapped: Auction[] = (list || []).map((a) => ({
          id: a.id,
          product: a.productId,
          start: Number(a.startPrice ?? 0),
          reserve: Number(a.reservePrice ?? 0),
          currentPrice: a.currentHighestBid == null ? undefined : Number(a.currentHighestBid),
          totalBids: a.totalBids,
          buyNow: a.buyNowPrice ? Number(a.buyNowPrice) : undefined,
          opens: new Date(a.opensAt).getTime(),
          ends: new Date(a.endsAt).getTime(),
          status: a.status,
          bids: [],
          paid: Boolean(a.paid),
          winner: a.winnerId,
          finalPrice: a.finalPrice ? Number(a.finalPrice) : undefined,
          payBy: a.payBy ? new Date(a.payBy).getTime() : undefined,
        }));
        setLiveAuctions(mapped);

        const missingIds = Array.from(
          new Set(
            mapped
              .map((a) => a.product)
              .filter((pid) => !state.products.some((p) => p.id === pid)),
          ),
        );
        if (missingIds.length > 0) {
          const fetched = await Promise.all(
            missingIds.map((pid) =>
              sprintBApi
                .getProductDetails(pid)
                .then((dto) => mapDtoToProduct(dto))
                .catch((error) => { if (error?.status === 404) return null; throw error; }),
            ),
          );
          if (!active) return;
          const mapObj: Record<string, Product> = {};
          fetched.forEach((p) => {
            if (p) mapObj[p.id] = p;
          });
          setExtraProducts(mapObj);
        }
      })
      .catch(() => { if (active) setCatalogError(true); })
      .finally(() => {
        if (active) setLoadingCatalog(false);
      });
    return () => {
      active = false;
    };
  }, [auctions, state.products, catalogRetry]);

  const needle = q.trim().toLowerCase();
  const minP = minPriceParam.trim() ? Number(minPriceParam) : null;
  const maxP = maxPriceParam.trim() ? Number(maxPriceParam) : null;
  const invalidPriceValue = [minP, maxP].some(value => value !== null && (!Number.isSafeInteger(value) || value < 0));
  const invalidPriceRange = invalidPriceValue || (minP !== null && maxP !== null && minP > maxP);

  useEffect(() => {
    if (!mobileFilters || desktopFilters) return;
    const drawer = filterDrawer.current;
    const previous = filterTrigger.current;
    const tabbable = () => drawer?.querySelectorAll<HTMLElement>("button:not([disabled]), input:not([disabled]), select:not([disabled])");
    tabbable()?.[0]?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMobileFilters(false);
      }
      if (event.key !== "Tab") return;
      const controls = tabbable();
      const first = controls?.[0];
      const last = controls?.[controls.length - 1];
      if (first && last && (!drawer?.contains(document.activeElement)
          || document.activeElement === (event.shiftKey ? first : last))) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      previous?.focus();
    };
  }, [mobileFilters, desktopFilters]);

  const updateParam = (key: string, val: string) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (val && val !== "ALL" && val !== "default" && val !== "Tất cả") {
          next.set(key, val);
        } else {
          next.delete(key);
        }
        if (key !== "page") next.delete("page");
        return next;
      },
      { replace: true },
    );
  };

  const productPool = useMemo(() => {
    const map = new Map<string, Product>();
    (auctions || USE_MOCK ? state.products : catalogProducts).forEach((p) => map.set(p.id, p));
    Object.values(extraProducts).forEach((p) => map.set(p.id, p));
    return Array.from(map.values());
  }, [state.products, extraProducts, auctions, catalogProducts]);

  const auctionPool = USE_MOCK ? state.auctions : liveAuctions;
  const categoryOptions = useMemo(() => {
    const set = new Set<string>(state.categories);
    productPool.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [state.categories, productPool]);
  const filtered = Boolean(q || category !== 'Tất cả' || condition !== 'ALL' || minPriceParam || maxPriceParam || status !== 'ALL' || sort !== 'default');
  const reset = () => {
    setParams(new URLSearchParams(), { replace: true });
    setMobileFilters(false);
  };
  const resetPriceRange = () => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("minPrice");
        next.delete("maxPrice");
        next.delete("page");
        return next;
      },
      { replace: true },
    );
  };

  const rows = useMemo(() => {
    if (invalidPriceRange) return [];
    if (auctions) {
      return auctionPool
        .map((a) => {
          const p = productPool.find((x) => x.id === a.product);
          return { a, p };
        })
        .filter((item): item is { a: Auction; p: Product } => Boolean(item.p))
        .filter(({ a, p }) => {
          if (status === "ENDED" && ["LIVE", "SCHEDULED"].includes(a.status)) return false;
          if (status === "RELISTED" && !auctionPool.some(previous => previous.product === a.product && previous.id !== a.id && previous.status === "UNSOLD" && previous.opens < a.opens)) return false;
          if (!["ALL", "ENDED", "RELISTED"].includes(status) && a.status !== status) return false;
          if (category !== "Tất cả" && p.category !== category) return false;
          if (condition !== "ALL" && (p.condition || "").toUpperCase() !== condition) return false;
          const price = auctionPrice(a);
          if (minP !== null && Number.isFinite(minP) && price < minP) return false;
          if (maxP !== null && Number.isFinite(maxP) && price > maxP) return false;
          if (needle) {
            const match =
              p.name.toLowerCase().includes(needle) ||
              (p.brand ?? "").toLowerCase().includes(needle) ||
              p.category.toLowerCase().includes(needle);
            if (!match) return false;
          }
          return true;
        });
    }

    return productPool
      .filter((p) => {
        if (p.moderation !== "APPROVED" || p.paused || p.kind !== "FIXED") return false;
        if (category !== "Tất cả" && p.category !== category) return false;
        if (condition !== "ALL" && (p.condition || "").toUpperCase() !== condition) return false;
        if (minP !== null && Number.isFinite(minP) && p.price < minP) return false;
        if (maxP !== null && Number.isFinite(maxP) && p.price > maxP) return false;
        if (needle) {
          const match =
            p.name.toLowerCase().includes(needle) ||
            (p.brand ?? "").toLowerCase().includes(needle) ||
            p.category.toLowerCase().includes(needle);
          if (!match) return false;
        }
        return true;
      })
      .map((p) => ({ p, a: undefined as Auction | undefined }));
  }, [auctions, auctionPool, productPool, status, category, condition, minP, maxP, needle, invalidPriceRange]);

  const sortedRows = useMemo(() => {
    const copy = [...rows];
    const rowPrice = (r: (typeof copy)[number]) => (r.a ? auctionPrice(r.a) : r.p.price);
    copy.sort((a, b) =>
      sort === "low"
        ? rowPrice(a) - rowPrice(b)
        : sort === "high"
          ? rowPrice(b) - rowPrice(a)
          : 0,
    );
    return copy;
  }, [rows, sort]);

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = sortedRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const unfilteredPoolCount = useMemo(() => {
    if (auctions) return auctionPool.length;
    return productPool.filter((p) => p.moderation === "APPROVED" && !p.paused && p.kind === "FIXED").length;
  }, [auctions, auctionPool, productPool]);

  const renderFilterFields = (
    <div id="catalog-filter-fields" className="catalog-filter-fields">
      <label>
        Danh mục
        <select value={category} onChange={(e) => updateParam("category", e.target.value)}>
          <option value="Tất cả">Tất cả</option>
          {categoryOptions.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </label>
      {auctions && (
        <label>
          Trạng thái phiên
          <select value={status} onChange={(e) => updateParam("status", e.target.value)}>
            <option value="ALL">Tất cả phiên</option>
            <option value="SCHEDULED">Sắp diễn ra</option>
            <option value="LIVE">Đang diễn ra</option>
            <option value="ENDED">Đã kết thúc</option>
            <option value="SOLD">Đã bán</option>
            <option value="UNSOLD">Không bán được</option>
            <option value="RELISTED">Đã lập phiên lại</option>
          </select>
        </label>
      )}
      <label>
        Tình trạng vật phẩm
        <select value={condition} onChange={(e) => updateParam("condition", e.target.value)}>
          <option value="ALL">Mọi tình trạng</option>
          <option value="NEW">Mới</option>
          <option value="LIKE_NEW">Như mới</option>
          <option value="VERY_GOOD">Rất tốt</option>
          <option value="GOOD">Tốt</option>
          <option value="ACCEPTABLE">Đã qua sử dụng</option>
        </select>
      </label>
      <label>
        Giá từ (₫)
        <input
          type="number"
          min={0}
          step={10000}
          placeholder="Từ 0 ₫"
          value={minPriceParam}
          onChange={(e) => updateParam("minPrice", e.target.value)}
        />
      </label>
      <label>
        Giá đến (₫)
        <input
          type="number"
          min={0}
          step={10000}
          placeholder="VD: 50000000"
          value={maxPriceParam}
          onChange={(e) => updateParam("maxPrice", e.target.value)}
        />
      </label>
      <label>
        Sắp xếp
        <select value={sort} onChange={(e) => updateParam("sort", e.target.value)}>
          <option value="default">Mặc định</option>
          <option value="low">Giá tăng dần</option>
          <option value="high">Giá giảm dần</option>
        </select>
      </label>
    </div>
  );

  const renderResults = catalogError ? (
    <section className="washi-state-panel washi-state-panel-error" role="alert">
      <p style={{ color: "var(--washi-vermilion, #941d17)", margin: "0 0 14px", fontWeight: 500 }}>
        {auctions
          ? "Không thể tải danh sách đấu giá từ hệ thống. Vui lòng thử lại."
          : "Không thể tải danh sách vật phẩm từ hệ thống. Vui lòng thử lại."}
      </p>
      <button type="button" className="washi-btn washi-btn-primary washi-btn-md" onClick={() => setCatalogRetry((value) => value + 1)}>
        <RefreshCw size={15} aria-hidden="true" /> Thử lại
      </button>
    </section>
  ) : loadingCatalog ? (
    <div className="washi-state-panel" role="status">
      <p className="washi-body" style={{ margin: 0 }}>
        {auctions ? "Đang tải danh sách phiên đấu giá…" : "Đang tải danh sách vật phẩm trên sàn…"}
      </p>
    </div>
  ) : invalidPriceRange ? null : pagedRows.length ? (
    <>
      <div className="product-grid">
        {pagedRows.map(({ p, a }) => (
          <ProductCard p={p} a={a} key={a?.id ?? p.id} />
        ))}
      </div>
      {totalPages > 1 && (
        <nav className="washi-pagination" aria-label="Phân trang danh sách">
          <button
            type="button"
            className="washi-btn washi-btn-outline washi-btn-sm"
            disabled={safePage <= 1}
            onClick={() => updateParam("page", String(safePage - 1))}
          >
            Trang trước
          </button>
          <span className="washi-pagination-info">
            Trang {safePage} / {totalPages}
          </span>
          <button
            type="button"
            className="washi-btn washi-btn-outline washi-btn-sm"
            disabled={safePage >= totalPages}
            onClick={() => updateParam("page", String(safePage + 1))}
          >
            Trang sau
          </button>
        </nav>
      )}
    </>
  ) : (
    <div className="washi-state-panel">
      <Empty
        title={
          unfilteredPoolCount === 0
            ? auctions
              ? "Hiện chưa có phiên đấu giá nào."
              : "Hiện chưa có vật phẩm mở bán."
            : auctions
              ? "Không có phiên đấu giá phù hợp với bộ lọc hiện tại."
              : "Không tìm thấy vật phẩm khớp với bộ lọc hiện tại."
        }
        description={
          unfilteredPoolCount === 0
            ? "Hãy quay lại sau để khám phá những vật phẩm tuyển chọn mới trên Torii."
            : "Thử điều chỉnh từ khóa, khoảng giá hoặc xóa bộ lọc đang chọn để xem thêm kết quả."
        }
      />
      {filtered && (
        <button type="button" className="washi-btn washi-btn-primary washi-btn-md" style={{ marginTop: "14px" }} onClick={reset}>
          Xóa tất cả bộ lọc
        </button>
      )}
    </div>
  );

  if (!auctions) {
    return (
      <main className="washi-page">
        <header className="washi-market-header">
          <div>
            <nav className="washi-breadcrumbs" aria-label="Đường dẫn">
              <Link to="/">TORII</Link>
              <span className="washi-breadcrumbs-sep" aria-hidden="true">/</span>
              <span className="washi-breadcrumbs-current">MARKETPLACE</span>
            </nav>
            <div className="washi-market-title-row">
              <h1 className="washi-h1">Chợ vật phẩm</h1>
              {!loadingCatalog && !catalogError && (
                <span className="washi-market-count-pill">
                  {filtered
                    ? `${sortedRows.length} / ${unfilteredPoolCount} sản phẩm`
                    : `${unfilteredPoolCount} sản phẩm sẵn sàng`}
                </span>
              )}
            </div>
          </div>
        </header>

        <div className="washi-market-workspace">
          <aside className="catalog-filters" aria-label="Bộ lọc sản phẩm">
            {!desktopFilters && mobileFilters && (
              <div
                className="catalog-filter-backdrop"
                aria-hidden="true"
                onClick={() => setMobileFilters(false)}
              />
            )}
            <div
              ref={filterDrawer}
              id="catalog-filter-drawer"
              className="catalog-filter-drawer"
              role={!desktopFilters && mobileFilters ? "dialog" : undefined}
              aria-modal={!desktopFilters && mobileFilters ? true : undefined}
              aria-label={!desktopFilters ? "Bộ lọc và sắp xếp" : undefined}
              hidden={!desktopFilters && !mobileFilters}
            >
              <div className="catalog-filter-drawer-header">
                <strong style={{ color: "var(--washi-ink, #1b1c1a)", fontSize: "1rem" }}>Bộ lọc &amp; Sắp xếp</strong>
                <button
                  type="button"
                  className="catalog-search-clear"
                  aria-label="Đóng bộ lọc"
                  onClick={() => setMobileFilters(false)}
                >
                  <X size={16} />
                </button>
              </div>
              {desktopFilters && (
                <div className="catalog-filter-sidebar-header">
                  <span className="catalog-filter-sidebar-title">
                    <SlidersHorizontal size={15} aria-hidden="true" />
                    <span>Bộ lọc tuyển chọn</span>
                  </span>
                  {filtered && (
                    <button type="button" className="text-button" onClick={reset} style={{ fontSize: "11px" }}>
                      THIẾT LẬP LẠI
                    </button>
                  )}
                </div>
              )}
              {renderFilterFields}
              <div className="catalog-filter-drawer-actions">
                <button type="button" className="washi-btn washi-btn-outline washi-btn-md" onClick={reset}>
                  Đặt lại bộ lọc
                </button>
                <button type="button" className="washi-btn washi-btn-primary washi-btn-md" onClick={() => setMobileFilters(false)}>
                  Áp dụng
                </button>
              </div>
            </div>
          </aside>

          <section className="washi-market-main">
            <div className="catalog-controls" style={{ marginBottom: 0 }}>
              <div className="catalog-search-row">
                <label className="catalog-search">
                  <Search size={17} aria-hidden="true" style={{ color: "var(--washi-ink-secondary, #59413e)", flexShrink: 0 }} />
                  <input
                    className="catalog-search-input"
                    type="search"
                    aria-label="Tìm vật phẩm"
                    placeholder="Tìm theo tên, thương hiệu hoặc danh mục"
                    value={q}
                    onChange={(e) => updateParam("q", e.target.value)}
                  />
                  {q && (
                    <button
                      type="button"
                      className="catalog-search-clear"
                      aria-label="Xóa từ khóa tìm kiếm"
                      onClick={() => updateParam("q", "")}
                    >
                      <X size={15} />
                    </button>
                  )}
                </label>
                {!desktopFilters && (
                  <button
                    type="button"
                    className="washi-btn washi-btn-outline washi-btn-md"
                    ref={filterTrigger}
                    aria-expanded={mobileFilters}
                    aria-controls="catalog-filter-drawer"
                    onClick={() => setMobileFilters((open) => !open)}
                  >
                    <SlidersHorizontal size={16} aria-hidden="true" /> Bộ lọc{filtered ? " •" : ""}
                  </button>
                )}
              </div>

              <div className="catalog-quick-pills" role="group" aria-label="Lọc nhanh theo danh mục">
                {["Tất cả", ...categoryOptions].map((catName) => {
                  const active = category === catName;
                  return (
                    <button
                      key={catName}
                      type="button"
                      className={`catalog-pill ${active ? "active" : ""}`}
                      aria-pressed={active}
                      onClick={() => updateParam("category", catName)}
                    >
                      {catName}
                    </button>
                  );
                })}
              </div>

              {invalidPriceRange && (
                <div className="catalog-price-error" role="alert">
                  <span>
                    {invalidPriceValue
                      ? "Nhập giá bằng số nguyên không âm, tính theo đồng."
                      : "Giá tối thiểu không được lớn hơn giá tối đa."}
                  </span>
                  <button type="button" className="text-button" onClick={resetPriceRange}>
                    Đặt lại khoảng giá
                  </button>
                </div>
              )}
            </div>

            <div className="catalog-result-bar">
              {!catalogError && !invalidPriceRange && (
                <p className="catalog-result-count" role="status">
                  {loadingCatalog
                    ? "Đang tải danh sách…"
                    : sortedRows.length
                      ? `Hiển thị ${sortedRows.length} vật phẩm`
                      : ""}
                </p>
              )}
              {filtered && (
                <button type="button" className="text-button" onClick={reset}>
                  Xóa bộ lọc
                </button>
              )}
            </div>

            {renderResults}
          </section>
        </div>
      </main>
    );
  }

  const liveAuctionCount = auctionPool.filter((a) => a.status === "LIVE").length;
  const scheduledAuctionCount = auctionPool.filter((a) => a.status === "SCHEDULED").length;

  return (
    <main className="washi-page">
      <header className="washi-auction-header">
        <div>
          <nav className="washi-breadcrumbs" aria-label="Đường dẫn" style={{ marginBottom: 10 }}>
            <Link to="/">TORII</Link>
            <span className="washi-breadcrumbs-sep" aria-hidden="true">/</span>
            <span className="washi-breadcrumbs-current">SÀN ĐẤU GIÁ</span>
          </nav>
          <div className="washi-auction-live-pill">
            <span className="washi-live-dot" aria-hidden="true" />
            <span>
              {liveAuctionCount > 0
                ? `${liveAuctionCount} PHIÊN ĐANG DIỄN RA`
                : "SÀN ĐẤU GIÁ TRỰC TUYẾN"}
            </span>
          </div>
          <h1 className="washi-h1">Sàn đấu giá trực tuyến</h1>
          <p className="washi-body" style={{ margin: "6px 0 0", maxWidth: 620 }}>
            Theo dõi các phiên đấu giá đang mở, sắp diễn ra và đã chốt với đồng hồ đếm ngược đồng bộ từ máy chủ Torii.
          </p>
        </div>

        {!loadingCatalog && !catalogError && (
          <div className="washi-auction-telemetry" aria-label="Thống kê phiên đấu giá">
            <div className="washi-auction-metric">
              <span className="washi-micro-label">ĐANG MỞ</span>
              <strong className="washi-auction-metric-value is-live">{liveAuctionCount}</strong>
            </div>
            <div className="washi-auction-divider" aria-hidden="true" />
            <div className="washi-auction-metric">
              <span className="washi-micro-label">SẮP DIỄN RA</span>
              <strong className="washi-auction-metric-value">{scheduledAuctionCount}</strong>
            </div>
            <div className="washi-auction-divider" aria-hidden="true" />
            <div className="washi-auction-metric">
              <span className="washi-micro-label">TỔNG PHIÊN</span>
              <strong className="washi-auction-metric-value">{auctionPool.length}</strong>
            </div>
          </div>
        )}
      </header>

      <div className="washi-auction-status-bar" role="group" aria-label="Bộ lọc nhanh tiến độ đấu giá">
        {[
          ["ALL", "Tất cả phiên"],
          ["LIVE", "Đang diễn ra"],
          ["SCHEDULED", "Sắp diễn ra"],
          ["ENDED", "Đã kết thúc"],
          ["SOLD", "Đã bán"],
          ["UNSOLD", "Không bán được"],
          ["RELISTED", "Đã lập phiên lại"],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            className="washi-orders-tab"
            aria-pressed={status === key}
            onClick={() => updateParam("status", key)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="catalog-controls">
        <div className="catalog-search-row">
          <label className="catalog-search">
            <Search size={17} aria-hidden="true" style={{ color: "var(--washi-ink-secondary, #59413e)", flexShrink: 0 }} />
            <input
              className="catalog-search-input"
              type="search"
              aria-label="Tìm vật phẩm"
              placeholder="Tìm phiên đấu giá theo tên, thương hiệu hoặc danh mục"
              value={q}
              onChange={(e) => updateParam("q", e.target.value)}
            />
            {q && (
              <button
                type="button"
                className="catalog-search-clear"
                aria-label="Xóa từ khóa tìm kiếm"
                onClick={() => updateParam("q", "")}
              >
                <X size={15} />
              </button>
            )}
          </label>
          {!desktopFilters && (
            <button
              type="button"
              className="washi-btn washi-btn-outline washi-btn-md"
              ref={filterTrigger}
              aria-expanded={mobileFilters}
              aria-controls="catalog-filter-drawer"
              onClick={() => setMobileFilters((open) => !open)}
            >
              <SlidersHorizontal size={16} aria-hidden="true" /> Bộ lọc{filtered ? " •" : ""}
            </button>
          )}
        </div>

        <div className="catalog-quick-pills" role="group" aria-label="Lọc nhanh theo danh mục">
          {["Tất cả", ...categoryOptions].map((catName) => {
            const active = category === catName;
            return (
              <button
                key={catName}
                type="button"
                className={`catalog-pill ${active ? "active" : ""}`}
                aria-pressed={active}
                onClick={() => updateParam("category", catName)}
              >
                {catName}
              </button>
            );
          })}
        </div>

        <div className="catalog-filters">
          {!desktopFilters && mobileFilters && (
            <div
              className="catalog-filter-backdrop"
              aria-hidden="true"
              onClick={() => setMobileFilters(false)}
            />
          )}
          <div
            ref={filterDrawer}
            id="catalog-filter-drawer"
            className="catalog-filter-drawer"
            role={!desktopFilters && mobileFilters ? "dialog" : undefined}
            aria-modal={!desktopFilters && mobileFilters ? true : undefined}
            aria-label={!desktopFilters ? "Bộ lọc và sắp xếp" : undefined}
            hidden={!desktopFilters && !mobileFilters}
          >
            <div className="catalog-filter-drawer-header">
              <strong style={{ color: "var(--washi-ink, #1b1c1a)", fontSize: "1rem" }}>Bộ lọc &amp; Sắp xếp</strong>
              <button
                type="button"
                className="catalog-search-clear"
                aria-label="Đóng bộ lọc"
                onClick={() => setMobileFilters(false)}
              >
                <X size={16} />
              </button>
            </div>
            {renderFilterFields}
            <div className="catalog-filter-drawer-actions">
              <button type="button" className="washi-btn washi-btn-outline washi-btn-md" onClick={reset}>
                Đặt lại bộ lọc
              </button>
              <button type="button" className="washi-btn washi-btn-primary washi-btn-md" onClick={() => setMobileFilters(false)}>
                Áp dụng
              </button>
            </div>
          </div>
        </div>
        {invalidPriceRange && (
          <div className="catalog-price-error" role="alert">
            <span>{invalidPriceValue ? "Nhập giá bằng số nguyên không âm, tính theo đồng."
              : "Giá tối thiểu không được lớn hơn giá tối đa."}</span>
            <button type="button" className="text-button" onClick={resetPriceRange}>
              Đặt lại khoảng giá
            </button>
          </div>
        )}
      </div>
      <div className="catalog-result-bar">
        {!catalogError && !invalidPriceRange && (
          <p className="catalog-result-count" role="status">
            {loadingCatalog
              ? "Đang tải danh sách…"
              : sortedRows.length
                ? `Hiển thị ${sortedRows.length} phiên đấu giá`
                : ""}
          </p>
        )}
        {filtered && (
          <button type="button" className="text-button" onClick={reset}>
            Xóa bộ lọc
          </button>
        )}
      </div>
      {renderResults}
    </main>
  );
}

export function ProductDetail() {
  const { id } = useParams(),
    { state, run, notify, busy } = useLab(),
    user = useUser(),
    nav = useNavigate();

  const [qty, setQty] = useState(1);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [liveProduct, setLiveProduct] = useState<Product | null>(null);
  const [linkedAuctionId, setLinkedAuctionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(!USE_MOCK);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadProduct = useCallback(async (targetId: string) => {
    if (USE_MOCK) {
      const local = state.products.find((item) => item.id === targetId) ?? null;
      setLiveProduct(local);
      const localAuc = state.auctions.find((a) => a.product === targetId);
      setLinkedAuctionId(localAuc?.id || null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    setLinkedAuctionId(null);
    try {
      const dto = await sprintBApi.getProductDetails(targetId);
      const mapped = mapDtoToProduct(dto);
      setLiveProduct(mapped);
      setActiveImageIdx(0);
      setQty(1);
      setLoading(false);

      if (dto.kind === "CONSIGNMENT") {
        void auctionApi
          .getAuctions()
          .then((list) => {
            const found = (list || []).find((x) => x.productId === mapped.id || x.productId === targetId);
            setLinkedAuctionId(found?.id || null);
          })
          .catch(() => {});
      }
    } catch (err) {
      setLiveProduct(null);
      setErrorMsg((err instanceof Error ? err.message : "") || "Không tìm thấy sản phẩm trên hệ thống.");
      setLoading(false);
    }
  }, [USE_MOCK]);

  useEffect(() => {
    if (id) {
      void loadProduct(id);
    }
  }, [id, loadProduct]);

  if (loading) {
    return (
      <main className="washi-page">
        <div className="washi-state-panel" role="status">
          <p className="washi-body" style={{ margin: 0 }}>
            Đang tải thông tin sản phẩm từ hệ thống…
          </p>
        </div>
      </main>
    );
  }

  if (!liveProduct) {
    const fallbackDesc =
      errorMsg && errorMsg.trim().toLowerCase() !== "không tìm thấy sản phẩm" && errorMsg.trim().toLowerCase() !== "không tìm thấy sản phẩm."
        ? errorMsg
        : "Sản phẩm hiện không khả dụng, đang tạm dừng bán hoặc đường dẫn không hợp lệ.";
    return (
      <main className="washi-page">
        <div className="washi-state-panel">
          <Empty
            title="Không tìm thấy sản phẩm"
            description={fallbackDesc}
            to="/products"
          />
          {id && (
            <button
              type="button"
              className="washi-btn washi-btn-outline washi-btn-sm"
              style={{ marginTop: "14px" }}
              onClick={() => void loadProduct(id)}
            >
              <RefreshCw size={14} aria-hidden="true" /> Thử tải lại
            </button>
          )}
        </div>
      </main>
    );
  }

  const p = liveProduct;
  const gallery =
    Array.isArray(p.images) && p.images.length > 0
      ? p.images
      : p.image
        ? [p.image]
        : [];
  const mainImage = gallery[Math.min(activeImageIdx, Math.max(0, gallery.length - 1))] || "";
  const avail = available(p);
  const isOwnProduct = user?.id === p.seller;
  const isOperationalRole = user?.role === "STAFF" || user?.role === "ADMIN";
  const isOtherSeller = user?.role === "SELLER" && !isOwnProduct;
  const modVisual = mapModerationStatus(p.moderation);
  const sellerLabel =
    p.sellerShopName ||
    p.sellerName ||
    state.users.find((u) => u.id === p.seller)?.name ||
    "Nhà bán hàng đã xác minh";
  const sellerScore =
    p.sellerScore ?? state.users.find((u) => u.id === p.seller)?.sellerScore ?? 100;
  const canBuyerPurchase =
    p.kind === "FIXED" && p.moderation === "APPROVED" && !p.paused && avail > 0;
  const itemRefCode =
    p.serial ||
    (/^demo-product-/i.test(p.id)
      ? `PRD-${p.id.replace(/^demo-product-/i, "").toUpperCase()}`
      : p.id.slice(-8).toUpperCase());

  return (
    <>
      <div className="washi-breadcrumb-strip">
        <div className="washi-breadcrumb-inner">
          <nav className="washi-breadcrumbs" aria-label="Đường dẫn">
            <Link to="/products">MARKETPLACE</Link>
            <span className="washi-breadcrumbs-sep" aria-hidden="true">/</span>
            <Link to={`/products?category=${encodeURIComponent(p.category)}`}>
              {p.category}
            </Link>
            <span className="washi-breadcrumbs-sep" aria-hidden="true">/</span>
            <span className="washi-breadcrumbs-current">{p.name}</span>
          </nav>
          <span className="washi-ref-tag">
            <span className="washi-ref-dot" aria-hidden="true" />
            <span>Mã SP: {itemRefCode}</span>
          </span>
        </div>
      </div>

      <main className="washi-page">
        <div className="washi-detail-grid">
          {/* Left Column: Gallery + Description */}
          <div className="washi-detail-gallery-col">
            <div className="washi-detail-stage">
              <ProductImage key={mainImage} className="detail-gallery-img" src={mainImage} alt={p.name} />
              {gallery.length > 1 && (
                <span className="washi-detail-stage-badge">
                  {String(activeImageIdx + 1).padStart(2, "0")} / {String(gallery.length).padStart(2, "0")}
                </span>
              )}
            </div>

            {gallery.length > 1 && (
              <div className="washi-detail-thumbs" role="group" aria-label="Thư viện ảnh sản phẩm">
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
                      alt={`${p.name} ảnh ${idx + 1}`}
                    />
                    <span className="washi-detail-thumb-index">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {p.description ? (
              <section className="washi-detail-description-card" aria-label="Mô tả sản phẩm">
                <span className="washi-micro-label">MÔ TẢ SẢN PHẨM</span>
                <p>{p.description}</p>
              </section>
            ) : null}
          </div>

          {/* Right Column: Specifications, Price & Purchase Controls */}
          <div className="washi-detail-info-col">
            <div>
              <div className="washi-detail-meta-row">
                <span className="washi-detail-kind-pill">
                  {p.kind === "CONSIGNMENT" ? "ĐẤU GIÁ KÝ GỬI" : "BÁN GIÁ CỐ ĐỊNH"} · {p.category}
                </span>
                <span className="washi-detail-stock-text">
                  {avail > 0 ? `Còn ${avail} sản phẩm` : "Hết hàng"}
                </span>
              </div>

              <h1 className="washi-detail-title">{p.name}</h1>

              {p.id.startsWith("qa26-product-") && (
                <p className="washi-body-sm" style={{ margin: "6px 0 0" }}>
                  Tin đăng kiểm thử · giá tham khảo · ảnh minh họa
                </p>
              )}

              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center", marginTop: "10px" }}>
                <Badge value={p.moderation} />
                {p.paused && (
                  <span className="washi-badge washi-badge-warning">
                    Tạm ngưng mở bán
                  </span>
                )}
                <span className="washi-body-sm">{modVisual.label}</span>
              </div>
            </div>

            <div className="washi-detail-price-card">
              <span className="washi-micro-label">GIÁ BÁN NIÊM YẾT</span>
              <p className="washi-detail-price-value">{money(p.price)}</p>
            </div>

            <section className="washi-spec-box" aria-label="Thông tin cốt lõi">
              <div className="washi-spec-header">
                <strong>THÔNG TIN CỐT LÕI</strong>
                <span className="washi-micro-label">{p.category}</span>
              </div>
              <dl className="washi-spec-rows">
                {p.brand && (
                  <div className="washi-spec-row">
                    <dt>Thương hiệu</dt>
                    <dd>{p.brand}</dd>
                  </div>
                )}
                <div className="washi-spec-row">
                  <dt>Tình trạng vật lý</dt>
                  <dd>{mapConditionLabel(p.condition)}</dd>
                </div>
                <div className="washi-spec-row">
                  <dt>Hình thức bán</dt>
                  <dd>{p.kind === "CONSIGNMENT" ? "Đấu giá ký gửi" : "Mua trực tiếp giá cố định"}</dd>
                </div>
                <div className="washi-spec-row">
                  <dt>Lưu giữ hiện vật</dt>
                  <dd>
                    {p.custody === "NEXUS"
                      ? "Lưu kho thẩm định Torii"
                      : "Người bán tự bảo quản & bàn giao"}
                  </dd>
                </div>
                {p.serial && (
                  <div className="washi-spec-row">
                    <dt>Số Serial / Định danh</dt>
                    <dd className="washi-mono">{p.serial}</dd>
                  </div>
                )}
                <div className="washi-spec-row">
                  <dt>Người bán</dt>
                  <dd style={{ display: "inline-flex", alignItems: "center", gap: "6px", flexWrap: "wrap", justifyContent: "flex-end" }}>
                    <Store size={14} aria-hidden="true" />
                    <strong>{sellerLabel}</strong>
                    <Check size={14} aria-hidden="true" style={{ color: "var(--washi-emerald)" }} />
                    <span className="washi-body-sm">(Uy tín {sellerScore}/100)</span>
                  </dd>
                </div>
                <div className="washi-spec-row">
                  <dt>Số lượng sẵn sàng</dt>
                  <dd className="washi-tabular">
                    {isOwnProduct || isOperationalRole
                      ? `${avail} khả dụng · Giữ VNPAY: ${p.reserved} · Đã phân bổ: ${p.allocated} · Đã bán: ${p.sold}`
                      : avail > 0
                        ? `${avail} sản phẩm sẵn sàng`
                        : "Hiện đã hết hàng"}
                  </dd>
                </div>
              </dl>
            </section>

            {p.kind === "CONSIGNMENT" ? (
              <div className="washi-notice-card">
                <strong>Vật phẩm thuộc luồng Đấu giá ký gửi</strong>
                <p>
                  Vật phẩm ký gửi không bán trực tiếp qua giỏ hàng mà được mở phiên đấu giá theo lịch thẩm định.
                </p>
                {linkedAuctionId ? (
                  <Link className="washi-btn washi-btn-primary washi-btn-lg" to={`/auctions/${linkedAuctionId}`}>
                    <Gavel size={17} aria-hidden="true" /> Vào phòng đấu giá ngay <ArrowUpRight size={17} aria-hidden="true" />
                  </Link>
                ) : (
                  <Link className="washi-btn washi-btn-primary washi-btn-lg" to="/auctions">
                    Xem danh sách phiên đấu giá <ArrowUpRight size={17} aria-hidden="true" />
                  </Link>
                )}
              </div>
            ) : isOwnProduct ? (
              <div className="washi-notice-card">
                <strong>Sản phẩm thuộc gian hàng của bạn</strong>
                <p>
                  Tài khoản Người bán không thể tự mua sản phẩm của chính mình. Bạn có thể cập nhật tồn kho, tạm dừng bán hoặc theo dõi đơn hàng trong Kênh Người Bán.
                </p>
                <Link className="washi-btn washi-btn-primary washi-btn-md" to="/seller">
                  Quản lý trong Kênh Người Bán <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </div>
            ) : isOtherSeller || isOperationalRole ? (
              <div className="washi-notice-card">
                <strong>Chế độ xem vai trò ({user?.role})</strong>
                <p>
                  Tài khoản hiện tại không thực hiện mua hàng trực tiếp. Để mua sắm, vui lòng sử dụng tài khoản Người mua độc lập.
                </p>
                <Link
                  className="washi-btn washi-btn-secondary washi-btn-md"
                  to={user?.role === "SELLER" ? "/seller" : user?.role === "STAFF" ? "/staff" : "/admin"}
                >
                  Về không gian làm việc <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </div>
            ) : !canBuyerPurchase ? (
              <div className="washi-notice-card">
                <strong>Sản phẩm hiện chưa sẵn sàng đặt mua</strong>
                <p>
                  {p.moderation !== "APPROVED"
                    ? "Sản phẩm đang chờ thẩm định hoặc cần người bán chỉnh sửa."
                    : p.paused
                      ? "Người bán đã tạm dừng nhận đơn cho vật phẩm này."
                      : "Sản phẩm hiện đã hết số lượng khả dụng."}
                </p>
              </div>
            ) : (
              <div className="washi-detail-purchase-box">
                <div className="washi-qty-row">
                  <label className="washi-label" htmlFor="product-detail-qty">
                    Số lượng
                  </label>
                  <div className="washi-qty-stepper">
                    <button
                      type="button"
                      className="washi-qty-btn"
                      aria-label="Bớt 1 sản phẩm"
                      disabled={busy || qty <= 1}
                      onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                    >
                      −
                    </button>
                    <input
                      id="product-detail-qty"
                      aria-label="Số lượng"
                      type="number"
                      min="1"
                      max={Math.max(1, avail)}
                      disabled={avail <= 0}
                      value={qty}
                      onChange={(e) => {
                        const n = Math.floor(Number(e.target.value));
                        if (!Number.isFinite(n) || n < 1) {
                          setQty(1);
                          return;
                        }
                        setQty(Math.min(Math.max(1, avail), n));
                      }}
                    />
                    <button
                      type="button"
                      className="washi-qty-btn"
                      aria-label="Thêm 1 sản phẩm"
                      disabled={busy || qty >= avail}
                      onClick={() => setQty((prev) => Math.min(Math.max(1, avail), prev + 1))}
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="washi-detail-cta-row">
                  <button
                    type="button"
                    className="washi-btn washi-btn-primary washi-btn-lg"
                    disabled={busy || avail <= 0 || qty < 1}
                    onClick={async () => {
                      if (!user) {
                        nav(`/login?next=/products/${p.id}`);
                        return;
                      }
                      const safeQty = Math.min(avail, Math.max(1, Math.floor(Number(qty) || 1)));
                      try {
                        if (!USE_MOCK) {
                          await cartApi.addToCart(p.id, safeQty);
                        }
                        const currentInCart = state.carts[user.id]?.[p.id] ?? 0;
                        await run({
                          type: "cart",
                          product: p.id,
                          quantity: Math.min(avail, currentInCart + safeQty),
                        });
                        notify("Đã thêm vật phẩm vào giỏ hàng.");
                      } catch (err) {
                        notify((err instanceof Error ? err.message : "") || "Không thể thêm vào giỏ hàng.");
                      }
                    }}
                  >
                    Thêm vào giỏ hàng
                  </button>
                  <button
                    type="button"
                    className="washi-btn washi-btn-secondary washi-btn-lg"
                    disabled={busy || avail <= 0 || qty < 1}
                    onClick={() => {
                      if (!user) {
                        nav(`/login?next=/products/${p.id}`);
                        return;
                      }
                      const safeQty = Math.min(avail, Math.max(1, Math.floor(Number(qty) || 1)));
                      const params = createSearchParams({ productId: p.id, qty: String(safeQty) });
                      nav({ pathname: "/checkout", search: params.toString() });
                    }}
                  >
                    <span>Mua ngay</span>
                    <ArrowUpRight size={17} aria-hidden="true" />
                  </button>
                </div>

                <p className="washi-body-sm" style={{ margin: 0 }}>
                  Hỗ trợ thanh toán COD hoặc cổng thanh toán trực tuyến VNPay · Giữ tồn kho 15 phút khi chờ thanh toán · Bảo vệ đơn hàng 7 ngày.
                </p>
              </div>
            )}

            {/* Chính sách vận chuyển & đổi trả trung thực */}
            <div className="washi-detail-policy-card">
              <div className="washi-detail-policy-item">
                <Truck size={15} aria-hidden="true" />
                <span>
                  Tiến độ giao nhận và mã vận đơn được cập nhật tại chi tiết đơn hàng.
                </span>
              </div>
              <div className="washi-detail-policy-item">
                <RotateCcw size={15} aria-hidden="true" />
                <span>
                  Hỗ trợ khiếu nại &amp; trả hàng trong 7 ngày sau khi giao kèm ảnh bằng chứng; tiền đơn hàng được tạm giữ bảo vệ người mua trong 7 ngày.
                </span>
              </div>
            </div>
          </div>
        </div>

        <section className="washi-related-section">
          <h2>Có thể bạn cũng yêu thích</h2>
          <div className="product-grid">
            {state.products
              .filter(
                (x) =>
                  x.id !== p.id &&
                  x.kind === "FIXED" &&
                  x.moderation === "APPROVED" &&
                  !x.paused,
              )
              .slice(0, 3)
              .map((x) => (
                <ProductCard p={x} key={x.id} />
              ))}
          </div>
        </section>
      </main>
    </>
  );
}
