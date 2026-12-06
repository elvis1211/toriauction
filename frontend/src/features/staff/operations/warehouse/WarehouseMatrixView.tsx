import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Grid3X3,
  Layers,
  List,
  Lock,
  MapPin,
  Search,
  ShieldAlert,
} from "lucide-react";
import { mapAuctionStatus } from "../../../../shared/presentation/statusMapper";
import {
  CUSTODY_LABELS,
  INSPECTION_LABELS,
  STORAGE_TYPE_LABELS,
  type InventoryItemSummaryDTO,
  type StorageLocationDTO,
  type WarehouseMatrixDTO,
  type WarehouseSummaryDTO,
} from "../../../../services/api/warehouseApi";
import type { CategoryDTO } from "../../../../services/api/sprintBApi";
import { TableScroll } from "../../../../shared/ui/TableScroll";

interface WarehouseMatrixViewProps {
  warehouses: WarehouseSummaryDTO[];
  selectedWarehouseId: string;
  onSelectWarehouse: (warehouseId: string) => void;
  matrix: WarehouseMatrixDTO | null;
  categories: CategoryDTO[];
  categoryFilter: string;
  onCategoryFilterChange: (catId: string) => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  onOpenItemDetail: (itemId: string) => void;
  onQuickAllocateItem?: (item: InventoryItemSummaryDTO) => void;
}

export function getCellVisualState(loc: StorageLocationDTO): {
  className: string;
  label: string;
  icon: "avail" | "occ" | "res" | "alert" | "unavail";
} {
  if (loc.status === "UNAVAILABLE") {
    return { className: "state-unavailable", label: "Không khả dụng", icon: "unavail" };
  }
  const hasAlert = loc.items.some(
    (it) =>
      it.inspectionStatus === "QUARANTINED" ||
      it.inspectionStatus === "DISCREPANCY_DETECTED" ||
      it.inspectionStatus === "REINSPECTION_REQUIRED",
  );
  if (hasAlert) {
    return { className: "state-alert", label: "Cần chú ý / Cách ly", icon: "alert" };
  }
  if (loc.currentOccupancy > 0 || loc.status === "OCCUPIED") {
    return { className: "state-occupied", label: "Đang lưu trữ", icon: "occ" };
  }
  if (loc.status === "RESERVED") {
    return { className: "state-reserved", label: "Đã giữ chỗ", icon: "res" };
  }
  return { className: "state-available", label: "Còn trống", icon: "avail" };
}

export function WarehouseMatrixView({
  warehouses,
  selectedWarehouseId,
  onSelectWarehouse,
  matrix,
  categories,
  categoryFilter,
  onCategoryFilterChange,
  searchQuery,
  onSearchQueryChange,
  onOpenItemDetail,
}: WarehouseMatrixViewProps) {
  const [viewMode, setViewMode] = useState<"matrix" | "list">("matrix");
  const [availabilityFilter, setAvailabilityFilter] = useState<string>("ALL");
  const [selectedCellId, setSelectedCellId] = useState<string | null>(null);
  const [selectedZoneChip, setSelectedZoneChip] = useState<string>("ACTIVE_OR_TOP");
  const [expandedZoneIds, setExpandedZoneIds] = useState<Record<string, boolean>>({});

  const allLocations = useMemo(() => {
    if (!matrix) return [];
    return matrix.zones.flatMap((z) => z.locations);
  }, [matrix]);

  const selectedCell = useMemo(
    () => allLocations.find((l) => l.id === selectedCellId) || null,
    [allLocations, selectedCellId],
  );

  const filteredZones = useMemo(() => {
    if (!matrix) return [];
    return matrix.zones
      .map((zone) => {
        const locs = zone.locations.filter((loc) => {
          if (availabilityFilter === "AVAILABLE") return loc.status === "AVAILABLE" && loc.currentOccupancy < loc.capacity;
          if (availabilityFilter === "OCCUPIED") return loc.currentOccupancy > 0;
          if (availabilityFilter === "ALERT") {
            return loc.items.some(
              (i) =>
                i.inspectionStatus === "QUARANTINED" ||
                i.inspectionStatus === "DISCREPANCY_DETECTED" ||
                i.inspectionStatus === "REINSPECTION_REQUIRED",
            );
          }
          if (availabilityFilter === "UNAVAILABLE") return loc.status === "UNAVAILABLE";
          return true;
        });
        return { ...zone, locations: locs };
      })
      .filter(
        (z) =>
          z.locations.length > 0 ||
          (availabilityFilter === "ALL" && !searchQuery.trim() && !categoryFilter),
      );
  }, [matrix, availabilityFilter, searchQuery, categoryFilter]);

  const visibleMatrixZones = useMemo(() => {
    if (selectedZoneChip === "ALL" || categoryFilter || searchQuery.trim() || availabilityFilter !== "ALL") {
      return filteredZones;
    }
    if (selectedZoneChip === "ACTIVE_OR_TOP") {
      const occupied = filteredZones.filter((z) => z.occupiedCapacity > 0);
      if (occupied.length > 0) return occupied;
      return filteredZones.slice(0, 4);
    }
    return filteredZones.filter((z) => z.id === selectedZoneChip);
  }, [filteredZones, selectedZoneChip, categoryFilter, searchQuery, availabilityFilter]);

  const isZoneExpanded = (zoneId: string, idx: number, occupied: number) => {
    if (expandedZoneIds[zoneId] !== undefined) return expandedZoneIds[zoneId];
    return occupied > 0 || idx < 3 || selectedZoneChip === zoneId || Boolean(categoryFilter || searchQuery.trim());
  };

  const toggleZone = (zoneId: string, currentlyExpanded: boolean) => {
    setExpandedZoneIds((prev) => ({ ...prev, [zoneId]: !currentlyExpanded }));
  };

  const kpis = matrix?.kpis;

  return (
    <div className="wms-shell">
      {/* KPI Strip */}
      {kpis && (
        <section aria-label="Chỉ số tồn kho theo thời gian thực" className="wms-kpi-strip">
          <div className="wms-kpi-tile">
            <span className="wms-kpi-label">Chờ nhập kho</span>
            <strong className="wms-kpi-value">{kpis.awaitingInbound}</strong>
            <span className="wms-kpi-sub">Ký gửi Premium có vận đơn</span>
          </div>
          <div className="wms-kpi-tile">
            <span className="wms-kpi-label">Đã nhận · Chờ xếp ô</span>
            <strong className="wms-kpi-value">{kpis.receivedPendingPutaway}</strong>
            <span className="wms-kpi-sub">Cần gán vị trí lưu kho</span>
          </div>
          <div className="wms-kpi-tile">
            <span className="wms-kpi-label">Đang lưu kho</span>
            <strong className="wms-kpi-value" style={{ color: "var(--washi-emerald)" }}>
              {kpis.storedCount}
            </strong>
            <span className="wms-kpi-sub">Đang bảo quản tại ô cố định</span>
          </div>
          <div className="wms-kpi-tile">
            <span className="wms-kpi-label">Chuẩn bị xuất kho</span>
            <strong className="wms-kpi-value" style={{ color: "var(--washi-info)" }}>
              {kpis.outboundPrepCount}
            </strong>
            <span className="wms-kpi-sub">Đã xuất: {kpis.releasedCount} · Hoàn: {kpis.returnedCount}</span>
          </div>
          <div className={`wms-kpi-tile ${kpis.attentionRequiredCount > 0 ? "is-alert" : ""}`}>
            <span className="wms-kpi-label">Cần chú ý / Cách ly</span>
            <strong className="wms-kpi-value" style={{ color: kpis.attentionRequiredCount > 0 ? "var(--washi-vermilion)" : undefined }}>
              {kpis.attentionRequiredCount}
            </strong>
            <span className="wms-kpi-sub">Cách ly: {kpis.quarantinedCount}</span>
          </div>
          <div className="wms-kpi-tile">
            <span className="wms-kpi-label">Tỷ lệ lấp đầy kho</span>
            <strong className="wms-kpi-value">{kpis.utilizationPercent}%</strong>
            <span className="wms-kpi-sub">
              {kpis.occupiedCapacity} / {kpis.totalCapacity} sức chứa
            </span>
          </div>
        </section>
      )}

      {/* Filter & View Switcher Toolbar */}
      <div className="wms-toolbar" role="region" aria-label="Bộ lọc ma trận kho">
        <select
          aria-label="Chọn kho lưu ký"
          value={selectedWarehouseId}
          onChange={(e) => {
            onSelectWarehouse(e.target.value);
            setSelectedCellId(null);
          }}
          style={{ minWidth: 200, fontWeight: 600 }}
        >
          {warehouses.map((w) => (
            <option key={w.id} value={w.id}>
              {w.code} — {w.name} ({w.occupiedCapacity}/{w.totalCapacity})
            </option>
          ))}
        </select>

        <div className="wms-search-wrap">
          <Search
            size={15}
            aria-hidden="true"
            style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--washi-ink-muted)" }}
          />
          <input
            type="search"
            aria-label="Tìm theo tên sản phẩm, mã vị trí, serial hoặc người bán"
            placeholder="Tìm vị trí (WH01-Z01...), sản phẩm, serial…"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            style={{ paddingLeft: 32, width: "100%", boxSizing: "border-box" }}
          />
        </div>

        <select
          aria-label="Lọc theo danh mục sản phẩm"
          value={categoryFilter}
          onChange={(e) => onCategoryFilterChange(e.target.value)}
          style={{ minWidth: 170 }}
        >
          <option value="">Tất cả danh mục (15)</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Lọc trạng thái ô lưu trữ"
          value={availabilityFilter}
          onChange={(e) => setAvailabilityFilter(e.target.value)}
          style={{ minWidth: 150 }}
        >
          <option value="ALL">Tất cả trạng thái ô</option>
          <option value="AVAILABLE">Chỉ ô còn trống</option>
          <option value="OCCUPIED">Chỉ ô đang chứa hàng</option>
          <option value="ALERT">Cần chú ý / Cách ly</option>
          <option value="UNAVAILABLE">Ô tạm khóa</option>
        </select>

        <div role="group" aria-label="Chế độ hiển thị kho" style={{ display: "inline-flex", gap: 4 }}>
          <button
            type="button"
            aria-pressed={viewMode === "matrix"}
            onClick={() => setViewMode("matrix")}
            className={`washi-btn washi-btn-sm ${viewMode === "matrix" ? "washi-btn-primary" : "washi-btn-outline"}`}
          >
            <Grid3X3 size={14} aria-hidden="true" />
            <span>Ma trận</span>
          </button>
          <button
            type="button"
            aria-pressed={viewMode === "list"}
            onClick={() => setViewMode("list")}
            className={`washi-btn washi-btn-sm ${viewMode === "list" ? "washi-btn-primary" : "washi-btn-outline"}`}
          >
            <List size={14} aria-hidden="true" />
            <span>Danh sách</span>
          </button>
        </div>
      </div>

      {/* Color + Icon + Text Legend */}
      <div className="wms-legend" aria-label="Chú giải trạng thái ô lưu trữ">
        <strong style={{ color: "var(--washi-ink)" }}>Chú giải ô kho:</strong>
        <span className="wms-legend-item">
          <span className="wms-swatch avail" aria-hidden="true" />
          <CheckCircle2 size={13} aria-hidden="true" color="#166534" />
          <span>Còn trống</span>
        </span>
        <span className="wms-legend-item">
          <span className="wms-swatch occ" aria-hidden="true" />
          <Box size={13} aria-hidden="true" color="#1e40af" />
          <span>Đang lưu trữ</span>
        </span>
        <span className="wms-legend-item">
          <span className="wms-swatch res" aria-hidden="true" />
          <Layers size={13} aria-hidden="true" color="#92400e" />
          <span>Đã giữ chỗ</span>
        </span>
        <span className="wms-legend-item">
          <span className="wms-swatch alert" aria-hidden="true" />
          <ShieldAlert size={13} aria-hidden="true" color="#941d17" />
          <span>Sai lệch / Cách ly</span>
        </span>
        <span className="wms-legend-item">
          <span className="wms-swatch unavail" aria-hidden="true" />
          <Lock size={13} aria-hidden="true" color="#4b5563" />
          <span>Tạm khóa / Bảo trì</span>
        </span>
      </div>

      {/* Cell Inspector Drawer/Panel */}
      {selectedCell && (
        <section className="wms-inspector-bar" aria-label={`Chi tiết ô lưu trữ ${selectedCell.locationCode}`}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 10 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <MapPin size={16} color="var(--washi-vermilion)" aria-hidden="true" />
                <strong style={{ fontFamily: "var(--font-washi-mono)", fontSize: "1rem" }}>
                  {selectedCell.locationCode}
                </strong>
                <span className="wms-pill wms-pill-neutral">{selectedCell.zoneName}</span>
                <span className="wms-pill wms-pill-info">
                  {STORAGE_TYPE_LABELS[selectedCell.locationType] || selectedCell.locationType}
                </span>
              </div>
              <p style={{ margin: "4px 0 0", fontSize: "0.83rem", color: "var(--washi-ink-secondary)" }}>
                Kệ {selectedCell.rackCode} · Tầng {selectedCell.shelfCode} · Ô {selectedCell.cellCode} · Sức chứa:{" "}
                <strong>
                  {selectedCell.currentOccupancy}/{selectedCell.capacity}
                </strong>{" "}
                ({getCellVisualState(selectedCell).label})
              </p>
            </div>
            <button
              type="button"
              className="washi-btn washi-btn-outline washi-btn-sm"
              onClick={() => setSelectedCellId(null)}
            >
              Đóng xem ô
            </button>
          </div>

          {selectedCell.items.length === 0 ? (
            <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--washi-ink-muted)" }}>
              Ô lưu trữ này hiện đang trống và sẵn sàng tiếp nhận hiện vật đúng danh mục khu vực.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {selectedCell.items.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 10,
                    padding: "10px 12px",
                    background: "var(--washi-warm)",
                    border: "1px solid var(--washi-border)",
                    borderRadius: 8,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                    {item.productImageUrl && (
                      <img
                        src={item.productImageUrl}
                        alt={item.productName}
                        style={{ width: 44, height: 44, borderRadius: 6, objectFit: "cover", flexShrink: 0 }}
                      />
                    )}
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ display: "block", fontSize: "0.9rem" }}>{item.productName}</strong>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
                        <span className="wms-pill wms-pill-info">{CUSTODY_LABELS[item.custodyStatus]}</span>
                        <span
                          className={`wms-pill ${
                            item.inspectionStatus === "INSPECTED"
                              ? "wms-pill-success"
                              : item.inspectionStatus === "PENDING_INSPECTION"
                              ? "wms-pill-neutral"
                              : "wms-pill-danger"
                          }`}
                        >
                          {INSPECTION_LABELS[item.inspectionStatus]}
                        </span>
                        {item.auctionStatus && (
                          <span className="wms-pill wms-pill-warning">Đấu giá: {mapAuctionStatus(item.auctionStatus).label}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="washi-btn washi-btn-primary washi-btn-sm"
                    onClick={() => onOpenItemDetail(item.id)}
                  >
                    Mở hồ sơ hiện vật
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Matrix View or Accessible List/Table View */}
      {!matrix ? (
        <div className="wms-zone-card" style={{ textAlign: "center", color: "var(--washi-ink-muted)" }}>
          Đang tải ma trận kho hàng…
        </div>
      ) : filteredZones.length === 0 ? (
        <div className="wms-zone-card" style={{ textAlign: "center", color: "var(--washi-ink-muted)", display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
          <span>Không có khu vực hoặc ô lưu trữ nào khớp bộ lọc hiện tại.</span>
          <button
            type="button"
            className="washi-btn washi-btn-outline washi-btn-sm"
            onClick={() => {
              onCategoryFilterChange("");
              onSearchQueryChange("");
              setAvailabilityFilter("ALL");
              setSelectedZoneChip("ACTIVE_OR_TOP");
            }}
          >
            Đặt lại bộ lọc kho
          </button>
        </div>
      ) : viewMode === "matrix" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {/* Responsive Zone Quick-Jump Controls (mobile dropdown + scannable chip strip + expand/collapse all) */}
          <div className="wms-zone-nav-bar" role="region" aria-label="Điều hướng nhanh khu vực kho">
            <select
              className="wms-zone-jump-select"
              aria-label="Chuyển nhanh khu vực kho"
              value={selectedZoneChip}
              onChange={(e) => {
                const next = e.target.value;
                setSelectedZoneChip(next);
                if (next !== "ACTIVE_OR_TOP" && next !== "ALL") {
                  setExpandedZoneIds((prev) => ({ ...prev, [next]: true }));
                }
              }}
            >
              <option value="ACTIVE_OR_TOP">
                Khu đang có hàng ({filteredZones.filter((z) => z.occupiedCapacity > 0).length})
              </option>
              <option value="ALL">Tất cả khu ({filteredZones.length})</option>
              {filteredZones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.code} — {z.name} ({z.occupiedCapacity}/{z.totalCapacity})
                </option>
              ))}
            </select>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              <button
                type="button"
                className="washi-btn washi-btn-ghost washi-btn-sm"
                onClick={() => {
                  const next: Record<string, boolean> = {};
                  visibleMatrixZones.forEach((z) => {
                    next[z.id] = false;
                  });
                  setExpandedZoneIds((prev) => ({ ...prev, ...next }));
                }}
              >
                Thu gọn tất cả
              </button>
              <button
                type="button"
                className="washi-btn washi-btn-ghost washi-btn-sm"
                onClick={() => {
                  const next: Record<string, boolean> = {};
                  visibleMatrixZones.forEach((z) => {
                    next[z.id] = true;
                  });
                  setExpandedZoneIds((prev) => ({ ...prev, ...next }));
                }}
              >
                Mở rộng khu đang xem
              </button>
            </div>
          </div>

          <div className="wms-zone-chips" role="group" aria-label="Chọn nhanh khu vực kho">
            <button
              type="button"
              className={`wms-zone-chip ${selectedZoneChip === "ACTIVE_OR_TOP" ? "is-active" : ""}`}
              onClick={() => setSelectedZoneChip("ACTIVE_OR_TOP")}
            >
              Khu đang có hàng ({filteredZones.filter((z) => z.occupiedCapacity > 0).length})
            </button>
            <button
              type="button"
              className={`wms-zone-chip ${selectedZoneChip === "ALL" ? "is-active" : ""}`}
              onClick={() => setSelectedZoneChip("ALL")}
            >
              Tất cả khu ({filteredZones.length})
            </button>
            {filteredZones.map((z) => (
              <button
                key={z.id}
                type="button"
                className={`wms-zone-chip ${selectedZoneChip === z.id ? "is-active" : ""}`}
                onClick={() => {
                  setSelectedZoneChip(z.id);
                  setExpandedZoneIds((prev) => ({ ...prev, [z.id]: true }));
                }}
              >
                <span>{z.code}</span>
                <span style={{ opacity: 0.85, fontWeight: 500 }}>
                  ({z.occupiedCapacity}/{z.totalCapacity})
                </span>
              </button>
            ))}
          </div>

          {visibleMatrixZones.map((zone, zoneIdx) => {
            const expanded = isZoneExpanded(zone.id, zoneIdx, zone.occupiedCapacity);
            const byRack = new Map<string, StorageLocationDTO[]>();
            for (const loc of zone.locations) {
              const arr = byRack.get(loc.rackCode) || [];
              arr.push(loc);
              byRack.set(loc.rackCode, arr);
            }
            return (
              <section key={zone.id} className="wms-zone-card" aria-label={`Khu vực ${zone.code} ${zone.name}`}>
                <div className="wms-zone-head">
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <span
                        style={{
                          fontFamily: "var(--font-washi-mono)",
                          fontWeight: 700,
                          fontSize: "0.82rem",
                          padding: "2px 8px",
                          borderRadius: 4,
                          background: "var(--washi-vermilion-soft)",
                          color: "var(--washi-vermilion)",
                          border: "1px solid var(--washi-vermilion-border)",
                        }}
                      >
                        {zone.code}
                      </span>
                      <h3 style={{ margin: 0, fontSize: "1rem", color: "var(--washi-ink)" }}>{zone.name}</h3>
                      {!zone.active && <span className="wms-pill wms-pill-danger">Ngưng hoạt động</span>}
                    </div>
                    <p style={{ margin: "4px 0 0", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>
                      {STORAGE_TYPE_LABELS[zone.storageType] || zone.storageType}
                      {zone.allowedCategoryNames.length > 0
                        ? ` · Danh mục: ${zone.allowedCategoryNames.join(", ")}`
                        : " · Khu vực vận hành chung"}
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", fontSize: "0.82rem" }}>
                    <span className="wms-pill wms-pill-success">{zone.availableCellCount} ô trống</span>
                    <span className="wms-pill wms-pill-neutral">
                      Lấp đầy: {zone.occupiedCapacity}/{zone.totalCapacity}
                    </span>
                    <button
                      type="button"
                      className="washi-btn washi-btn-ghost washi-btn-sm"
                      aria-expanded={expanded}
                      onClick={() => toggleZone(zone.id, expanded)}
                    >
                      {expanded ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
                      <span>{expanded ? "Thu gọn" : `Xem ${zone.locations.length} ô`}</span>
                    </button>
                  </div>
                </div>

                {!expanded ? null : zone.locations.length === 0 ? (
                  <p style={{ margin: 0, fontSize: "0.83rem", color: "var(--washi-ink-muted)" }}>
                    Chưa có ô lưu trữ nào khớp bộ lọc trong khu vực này.
                  </p>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {Array.from(byRack.entries()).map(([rackCode, rackLocs]) => (
                      <div key={rackCode} className="wms-rack-block">
                        <div className="wms-rack-title">KỆ {rackCode} ({rackLocs.length} ô)</div>
                        <div className="wms-cell-grid">
                          {rackLocs.map((loc) => {
                            const state = getCellVisualState(loc);
                            const isSelected = selectedCellId === loc.id;
                            return (
                              <button
                                key={loc.id}
                                type="button"
                                className={`wms-cell-btn ${state.className} ${isSelected ? "is-selected" : ""}`}
                                aria-pressed={isSelected}
                                onClick={() => setSelectedCellId(isSelected ? null : loc.id)}
                              >
                                <div className="wms-cell-meta">
                                  <span className="wms-cell-code">{loc.locationCode}</span>
                                  {state.icon === "alert" && <AlertTriangle size={14} color="#941d17" aria-hidden="true" />}
                                  {state.icon === "unavail" && <Lock size={13} color="#4b5563" aria-hidden="true" />}
                                  {state.icon === "occ" && <Box size={13} color="#1e40af" aria-hidden="true" />}
                                  {state.icon === "avail" && <CheckCircle2 size={13} color="#166534" aria-hidden="true" />}
                                </div>
                                <div className="wms-cell-meta">
                                  <span>
                                    {loc.shelfCode} · {loc.cellCode}
                                  </span>
                                  <strong style={{ fontVariantNumeric: "tabular-nums" }}>
                                    {loc.currentOccupancy}/{loc.capacity}
                                  </strong>
                                </div>
                                {loc.items.length > 0 ? (
                                  <div className="wms-cell-item-preview" title={loc.items[0].productName}>
                                    {loc.items[0].productName}
                                    {loc.items.length > 1 ? ` (+${loc.items.length - 1})` : ""}
                                  </div>
                                ) : (
                                  <div style={{ fontSize: "0.74rem", color: "var(--washi-ink-muted)" }}>{state.label}</div>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <section className="wms-zone-card">
          <TableScroll className="table-wrap" pinActions>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--washi-border)", background: "var(--washi-warm)" }}>
                  <th style={{ padding: "10px 12px", fontSize: "0.8rem" }}>Mã vị trí</th>
                  <th style={{ padding: "10px 12px", fontSize: "0.8rem" }}>Khu vực</th>
                  <th style={{ padding: "10px 12px", fontSize: "0.8rem" }}>Trạng thái</th>
                  <th style={{ padding: "10px 12px", fontSize: "0.8rem" }}>Sức chứa</th>
                  <th style={{ padding: "10px 12px", fontSize: "0.8rem" }}>Hiện vật đang lưu</th>
                  <th style={{ padding: "10px 12px", fontSize: "0.8rem", textAlign: "right" }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredZones.flatMap((z) => z.locations).map((loc) => {
                  const state = getCellVisualState(loc);
                  return (
                    <tr key={loc.id} style={{ borderBottom: "1px solid var(--washi-warm)" }}>
                      <td style={{ padding: "10px 12px", fontFamily: "var(--font-washi-mono)", fontSize: "0.82rem", fontWeight: 600 }}>
                        {loc.locationCode}
                      </td>
                      <td style={{ padding: "10px 12px", fontSize: "0.84rem" }}>
                        {loc.zoneCode} — {loc.zoneName}
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        <span
                          className={`wms-pill ${
                            state.icon === "alert"
                              ? "wms-pill-danger"
                              : state.icon === "occ"
                              ? "wms-pill-info"
                              : state.icon === "avail"
                              ? "wms-pill-success"
                              : "wms-pill-neutral"
                          }`}
                        >
                          {state.label}
                        </span>
                      </td>
                      <td style={{ padding: "10px 12px", fontVariantNumeric: "tabular-nums" }}>
                        {loc.currentOccupancy} / {loc.capacity}
                      </td>
                      <td style={{ padding: "10px 12px", fontSize: "0.84rem" }}>
                        {loc.items.length > 0 ? loc.items.map((i) => i.productName).join(", ") : "—"}
                      </td>
                      <td style={{ padding: "10px 12px", textAlign: "right" }}>
                        {loc.items.length > 0 ? (
                          <button
                            type="button"
                            className="washi-btn washi-btn-outline washi-btn-sm"
                            onClick={() => onOpenItemDetail(loc.items[0].id)}
                          >
                            Xem hiện vật
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="washi-btn washi-btn-ghost washi-btn-sm"
                            onClick={() => setSelectedCellId(loc.id)}
                          >
                            Xem ô
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableScroll>
        </section>
      )}
    </div>
  );
}
