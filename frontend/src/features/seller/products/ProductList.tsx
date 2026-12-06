import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import type { Product } from "../../../lab/domain";
import { Badge, money } from "../../../lab/ui";
import { available, isVerifiedNexusCustody } from "../../../lab/domain";
import { mapConditionLabel } from "../../../shared/presentation/statusMapper";
import { WashiBadge, WashiButton } from "../../../shared/ui/WashiPrimitives";
import { InventoryThumbnail } from "../../../components/common/InventoryThumbnail";

interface ProductListProps {
  products: Product[];
  kind?: "FIXED" | "CONSIGNMENT" | "ALL";
  moderationFilter?: string;
  onModerationFilterChange?: (val: string) => void;
  busy?: boolean;
  onEdit: (product: Product) => void;
  onPauseToggle: (productId: string, nextPaused: boolean) => void;
  onRequestAuction: (product: Product) => void;
  consignedProductIds?: Set<string>;
}

export function ProductList({
  products,
  kind = "FIXED",
  moderationFilter = "ALL",
  onModerationFilterChange,
  busy,
  onEdit,
  onPauseToggle,
  onRequestAuction,
  consignedProductIds,
}: ProductListProps) {
  const [search, setSearch] = useState("");
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(min-width: 1024px)").matches
      : true,
  );

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = () => setIsDesktop(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const query = search.trim().toLowerCase();

  const filtered = products
    .filter((p) => (kind === "ALL" ? true : p.kind === kind))
    .filter((p) =>
      moderationFilter === "ALL" ? true : p.moderation === moderationFilter,
    )
    .filter(
      (p) =>
        !query ||
        p.name.toLowerCase().includes(query) ||
        (p.category || "").toLowerCase().includes(query) ||
        (p.serial || "").toLowerCase().includes(query),
    );

  const renderCustodyMeta = (p: Product) => {
    if (p.kind !== "CONSIGNMENT") return null;
    if (isVerifiedNexusCustody(p)) {
      return (
        <WashiBadge tone="success">Lưu kho sàn (Đã nhập kho)</WashiBadge>
      );
    }
    if (p.custodyStatus === "REQUESTED") {
      return (
        <WashiBadge tone="warning">Chờ vận hành xác nhận kho</WashiBadge>
      );
    }
    return <WashiBadge tone="neutral">Ký gửi đấu giá</WashiBadge>;
  };

  const renderActions = (p: Product, alreadyConsigned: boolean) => (
    <>
      <WashiButton
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onEdit(p)}
      >
        {p.moderation === "REJECTED" ? "Sửa & Gửi duyệt lại" : "Chỉnh sửa"}
      </WashiButton>
      {p.kind === "FIXED" && p.moderation === "APPROVED" ? (
        <WashiButton
          type="button"
          variant={p.paused ? "secondary" : "danger"}
          size="sm"
          disabled={busy}
          onClick={() => onPauseToggle(p.id, !p.paused)}
        >
          {p.paused ? "Mở bán lại" : "Tạm dừng"}
        </WashiButton>
      ) : null}
      {p.kind === "CONSIGNMENT" ? (
        <WashiButton
          type="button"
          variant={
            p.moderation === "APPROVED" && !alreadyConsigned
              ? "primary"
              : "outline"
          }
          size="sm"
          disabled={p.moderation !== "APPROVED" || alreadyConsigned}
          onClick={() => onRequestAuction(p)}
        >
          {alreadyConsigned ? "Đã mở hồ sơ ký gửi" : "Mở hồ sơ đấu giá"}
        </WashiButton>
      ) : null}
    </>
  );

  return (
    <div className="washi-inv-wrap">
      <div className="washi-inv-toolbar">
        <div className="washi-inv-controls">
          <div className="washi-inv-search-box">
            <Search
              size={15}
              className="washi-inv-search-icon"
              aria-hidden="true"
            />
            <input
              type="search"
              className="washi-inv-search-input"
              aria-label="Tìm theo tên vật phẩm, danh mục, serial"
              placeholder="Tìm theo tên vật phẩm, danh mục, serial..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {onModerationFilterChange ? (
            <select
              className="washi-inv-select"
              aria-label="Lọc theo trạng thái kiểm duyệt"
              value={moderationFilter}
              onChange={(e) => onModerationFilterChange(e.target.value)}
            >
              <option value="ALL">Tất cả trạng thái duyệt</option>
              <option value="APPROVED">Đã duyệt</option>
              <option value="PENDING">Chờ duyệt</option>
              <option value="REJECTED">Bị từ chối</option>
            </select>
          ) : null}
        </div>

        <span className="washi-inv-count">
          Hiển thị {filtered.length} vật phẩm
        </span>
      </div>

      {/* Desktop Structured Inventory Table (>= 1024px) — single live DOM view */}
      {isDesktop ? (
      <div className="washi-inv-table-card">
        <table className="washi-inv-table">
          <thead>
            <tr>
              <th>Vật phẩm</th>
              <th>Kiểm duyệt &amp; Lưu ký</th>
              <th>Khả dụng (Tồn / Giữ / Giao)</th>
              <th>Giá niêm yết</th>
              <th style={{ textAlign: "right" }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  style={{
                    padding: "32px 16px",
                    textAlign: "center",
                    color: "var(--washi-ink-secondary)",
                  }}
                >
                  Không có vật phẩm nào phù hợp với bộ lọc hiện tại.
                </td>
              </tr>
            ) : (
              filtered.map((p) => {
                const alreadyConsigned = consignedProductIds?.has(p.id) ?? false;
                const availCount = available(p);
                return (
                  <tr key={p.id}>
                    <td>
                      <div className="washi-inv-item-cell">
                        <InventoryThumbnail src={p.image} name={p.name} />
                        <div style={{ minWidth: 0 }}>
                          <strong className="washi-inv-item-title">
                            {p.name}
                          </strong>
                          <small className="washi-inv-item-meta">
                            {p.category} · {mapConditionLabel(p.condition)}
                            {p.serial ? ` · Serial: ${p.serial}` : ""}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "flex-start",
                          gap: 5,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            gap: 5,
                            flexWrap: "wrap",
                            alignItems: "center",
                          }}
                        >
                          <Badge value={p.moderation} />
                          <WashiBadge
                            tone={p.kind === "CONSIGNMENT" ? "gold" : "neutral"}
                          >
                            {p.kind === "CONSIGNMENT"
                              ? "Ký gửi"
                              : "Bán trực tiếp"}
                          </WashiBadge>
                        </div>
                        {p.paused ? (
                          <WashiBadge tone="warning">
                            Đang tạm dừng bán
                          </WashiBadge>
                        ) : null}
                        {renderCustodyMeta(p)}
                        {p.rejectionNote ? (
                          <small className="washi-inv-rejection">
                            Lý do: {p.rejectionNote}
                          </small>
                        ) : null}
                      </div>
                    </td>
                    <td>
                      <div
                        className={`washi-inv-stock-avail ${availCount > 0 ? "is-ok" : "is-empty"}`}
                      >
                        Còn bán: {availCount}
                      </div>
                      <small className="washi-inv-item-meta">
                        Tổng {p.stock} · Giữ {p.reserved + p.allocated} · Đã
                        bán {p.sold}
                      </small>
                    </td>
                    <td>
                      <span className="washi-inv-price">
                        {p.kind === "FIXED"
                          ? money(p.price)
                          : `Tham khảo: ${money(p.price)}`}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <div className="washi-inv-actions">
                        {renderActions(p, alreadyConsigned)}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      ) : (
      /* Mobile Responsive Inventory Cards (< 1024px — zero horizontal overflow at 320px/375px) */
      <div className="washi-inv-mobile-list">
        {filtered.length === 0 ? (
          <div className="washi-card-warm" style={{ textAlign: "center" }}>
            <p className="washi-body-sm" style={{ margin: 0 }}>
              Không có vật phẩm nào phù hợp với bộ lọc hiện tại.
            </p>
          </div>
        ) : (
          filtered.map((p) => {
            const alreadyConsigned = consignedProductIds?.has(p.id) ?? false;
            const availCount = available(p);
            return (
              <article key={p.id} className="washi-inv-mobile-card">
                <div className="washi-inv-item-cell">
                  <InventoryThumbnail src={p.image} name={p.name} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <strong className="washi-inv-item-title">{p.name}</strong>
                    <small className="washi-inv-item-meta">
                      {p.category} · {mapConditionLabel(p.condition)}
                      {p.serial ? ` · Serial: ${p.serial}` : ""}
                    </small>
                  </div>
                </div>

                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <Badge value={p.moderation} />
                  <WashiBadge
                    tone={p.kind === "CONSIGNMENT" ? "gold" : "neutral"}
                  >
                    {p.kind === "CONSIGNMENT" ? "Ký gửi" : "Bán trực tiếp"}
                  </WashiBadge>
                  {p.paused ? (
                    <WashiBadge tone="warning">Đang tạm dừng bán</WashiBadge>
                  ) : null}
                  {renderCustodyMeta(p)}
                </div>

                {p.rejectionNote ? (
                  <small
                    className="washi-inv-rejection"
                    style={{ maxWidth: "100%" }}
                  >
                    Lý do: {p.rejectionNote}
                  </small>
                ) : null}

                <div className="washi-inv-mobile-metrics">
                  <div>
                    <span className="washi-micro-label">Giá niêm yết</span>
                    <div
                      className="washi-inv-price"
                      style={{ whiteSpace: "normal", marginTop: 2 }}
                    >
                      {p.kind === "FIXED"
                        ? money(p.price)
                        : `Tham khảo: ${money(p.price)}`}
                    </div>
                  </div>
                  <div>
                    <span className="washi-micro-label">Tồn kho</span>
                    <div
                      className={`washi-inv-stock-avail ${availCount > 0 ? "is-ok" : "is-empty"}`}
                      style={{ marginTop: 2 }}
                    >
                      Còn bán: {availCount}
                    </div>
                    <small className="washi-inv-item-meta">
                      Tổng {p.stock} · Giữ {p.reserved + p.allocated} · Bán{" "}
                      {p.sold}
                    </small>
                  </div>
                </div>

                <div className="washi-inv-mobile-actions">
                  {renderActions(p, alreadyConsigned)}
                </div>
              </article>
            );
          })
        )}
      </div>
      )}
    </div>
  );
}
