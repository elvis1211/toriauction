import { useCallback, useEffect, useMemo, useState } from "react";
import { Building2, Edit3, Grid3X3, Layers, Lock, Plus, RefreshCw, ShieldCheck, Unlock } from "lucide-react";
import {
  AUDIT_EVENT_LABELS,
  LOCATION_STATUS_LABELS,
  STORAGE_TYPE_LABELS,
  WAREHOUSE_STATUS_LABELS,
  warehouseApi,
  type AuditEventDTO,
  type StorageLocationDTO,
  type StorageType,
  type WarehouseMatrixDTO,
  type WarehouseStatus,
  type WarehouseSummaryDTO,
  type WarehouseZoneDTO,
} from "../../services/api/warehouseApi";
import type { CategoryDTO } from "../../services/api/sprintBApi";
import { Modal } from "../../lab/ui";
import { paginate } from "../../shared/presentation/pagination";
import { PageNavigation } from "../../shared/ui/PageNavigation";
import { TableScroll } from "../../shared/ui/TableScroll";
import "../staff/operations/warehouse/warehouse-wms.css";

interface AdminWarehouseConfigPanelProps {
  categories: CategoryDTO[];
  notify: (msg: string) => void;
}

export function AdminWarehouseConfigPanel({ categories, notify }: AdminWarehouseConfigPanelProps) {
  const [warehouses, setWarehouses] = useState<WarehouseSummaryDTO[]>([]);
  const [selectedWhId, setSelectedWhId] = useState("");
  const [selectedZoneId, setSelectedZoneId] = useState("");
  const [matrix, setMatrix] = useState<WarehouseMatrixDTO | null>(null);
  const [audits, setAudits] = useState<AuditEventDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  // Filters & Pagination
  const [zoneSearch, setZoneSearch] = useState("");
  const [cellSearch, setCellSearch] = useState("");
  const [cellPage, setCellPage] = useState(1);
  const [auditPage, setAuditPage] = useState(1);
  const CELLS_PAGE_SIZE = 12;
  const AUDIT_PAGE_SIZE = 10;

  // Modals (replaces permanently stacked creation forms)
  const [showCreateWhModal, setShowCreateWhModal] = useState(false);
  const [showZoneModal, setShowZoneModal] = useState<"create" | "edit" | null>(null);
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [editCellTarget, setEditCellTarget] = useState<StorageLocationDTO | null>(null);
  const [editCellCapacity, setEditCellCapacity] = useState(1);
  const [editCellNotes, setEditCellNotes] = useState("");

  // Create Warehouse form
  const [whCode, setWhCode] = useState("");
  const [whName, setWhName] = useState("");
  const [whRegion, setWhRegion] = useState("");
  const [whDesc, setWhDesc] = useState("");

  // Create / Edit Zone form
  const [editingZone, setEditingZone] = useState<WarehouseZoneDTO | null>(null);
  const [zCode, setZCode] = useState("");
  const [zName, setZName] = useState("");
  const [zType, setZType] = useState<StorageType>("STANDARD_SHELF");
  const [zCap, setZCap] = useState(20);
  const [zCats, setZCats] = useState<string[]>([]);
  const [catSearch, setCatSearch] = useState("");

  // Batch create cells form
  const [batchZoneId, setBatchZoneId] = useState("");
  const [rackCode, setRackCode] = useState("R02");
  const [shelfCount, setShelfCount] = useState(2);
  const [cellsPerShelf, setCellsPerShelf] = useState(2);
  const [cellCapacity, setCellCapacity] = useState(1);

  const loadAll = useCallback(
    async (preferWhId?: string, preferZoneId?: string) => {
      setLoading(true);
      try {
        const list = await warehouseApi.adminListWarehouses();
        setWarehouses(list);
        const targetId = preferWhId || selectedWhId || list[0]?.id || "";
        if (targetId) {
          setSelectedWhId(targetId);
          const [m, a] = await Promise.all([
            warehouseApi.getMatrix({ warehouseId: targetId }),
            warehouseApi.adminGetAuditEvents({ warehouseId: targetId, page: 0, size: 50 }),
          ]);
          setMatrix(m);
          setAudits(a.content);
          if (m.zones.length > 0) {
            const nextZone =
              (preferZoneId && m.zones.some((z) => z.id === preferZoneId) && preferZoneId) ||
              (selectedZoneId && m.zones.some((z) => z.id === selectedZoneId) && selectedZoneId) ||
              m.zones[0].id;
            setSelectedZoneId(nextZone);
            setBatchZoneId(nextZone);
          } else {
            setSelectedZoneId("");
            setBatchZoneId("");
          }
        }
      } catch (err) {
        notify(err instanceof Error ? err.message : "Không thể tải cấu hình kho WMS.");
      } finally {
        setLoading(false);
      }
    },
    [notify, selectedWhId, selectedZoneId],
  );

  useEffect(() => {
    void loadAll();
  }, []);

  // Aggregate real WMS KPIs across all configured warehouses
  const wmsKpis = useMemo(() => {
    const activeWh = warehouses.filter((w) => w.status === "ACTIVE").length;
    const maintWh = warehouses.filter((w) => w.status !== "ACTIVE").length;
    const totalZones = warehouses.reduce((sum, w) => sum + w.zoneCount, 0);
    const totalLocs = warehouses.reduce((sum, w) => sum + w.locationCount, 0);
    const totalCap = warehouses.reduce((sum, w) => sum + w.totalCapacity, 0);
    const totalOcc = warehouses.reduce((sum, w) => sum + w.occupiedCapacity, 0);
    const unavailableLocs = warehouses.reduce((sum, w) => sum + (w.unavailableLocationCount ?? 0), 0);
    return { activeWh, maintWh, totalZones, totalLocs, totalCap, totalOcc, unavailableLocs };
  }, [warehouses]);

  const filteredZones = useMemo(() => {
    if (!matrix) return [];
    const q = zoneSearch.trim().toLowerCase();
    if (!q) return matrix.zones;
    return matrix.zones.filter(
      (z) =>
        z.code.toLowerCase().includes(q) ||
        z.name.toLowerCase().includes(q) ||
        z.allowedCategoryNames.some((c) => c.toLowerCase().includes(q)),
    );
  }, [matrix, zoneSearch]);

  const activeZone = useMemo(
    () => matrix?.zones.find((z) => z.id === selectedZoneId) || filteredZones[0] || null,
    [matrix, selectedZoneId, filteredZones],
  );

  const filteredCells = useMemo(() => {
    if (!activeZone) return [];
    const q = cellSearch.trim().toLowerCase();
    if (!q) return activeZone.locations;
    return activeZone.locations.filter(
      (l) =>
        l.locationCode.toLowerCase().includes(q) ||
        l.rackCode.toLowerCase().includes(q) ||
        (LOCATION_STATUS_LABELS[l.status] || l.status).toLowerCase().includes(q),
    );
  }, [activeZone, cellSearch]);

  const cellPagination = paginate(filteredCells, cellPage, CELLS_PAGE_SIZE);
  const auditPagination = paginate(audits, auditPage, AUDIT_PAGE_SIZE);

  const filteredCategories = useMemo(() => {
    const q = catSearch.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter((c) => c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q));
  }, [categories, catSearch]);

  const openCreateZoneModal = () => {
    setEditingZone(null);
    setZCode("");
    setZName("");
    setZType("STANDARD_SHELF");
    setZCap(20);
    setZCats([]);
    setCatSearch("");
    setShowZoneModal("create");
  };

  const openEditZoneModal = (zone: WarehouseZoneDTO) => {
    setEditingZone(zone);
    setZCode(zone.code);
    setZName(zone.name);
    setZType(zone.storageType);
    setZCap(zone.maxCapacity);
    setZCats(zone.allowedCategoryIds || []);
    setCatSearch("");
    setShowZoneModal("edit");
  };

  const handleCreateWarehouse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!whCode.trim() || !whName.trim()) return;
    setBusy(true);
    try {
      const created = await warehouseApi.adminCreateWarehouse({
        code: whCode.trim(),
        name: whName.trim(),
        description: whDesc.trim() || undefined,
        syntheticRegionLabel: whRegion.trim() || undefined,
      });
      notify(`Đã tạo kho ${created.code} thành công.`);
      setWhCode("");
      setWhName("");
      setWhRegion("");
      setWhDesc("");
      setShowCreateWhModal(false);
      await loadAll(created.id);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Không thể tạo kho mới.");
    } finally {
      setBusy(false);
    }
  };

  const handleToggleWarehouseStatus = async (wh: WarehouseSummaryDTO, status: WarehouseStatus) => {
    setBusy(true);
    try {
      await warehouseApi.adminUpdateWarehouse(wh.id, { status });
      notify(`Đã cập nhật trạng thái kho ${wh.code} thành "${WAREHOUSE_STATUS_LABELS[status]}".`);
      await loadAll(wh.id);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Không thể cập nhật trạng thái kho.");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWhId || !zName.trim()) return;
    setBusy(true);
    try {
      if (showZoneModal === "edit" && editingZone) {
        const updated = await warehouseApi.adminUpdateZone(editingZone.id, {
          name: zName.trim(),
          storageType: zType,
          maxCapacity: zCap,
          allowedCategoryIds: zCats,
        });
        notify(`Đã cập nhật khu vực ${updated.code}.`);
        setShowZoneModal(null);
        await loadAll(selectedWhId, updated.id);
      } else {
        if (!zCode.trim()) return;
        const created = await warehouseApi.adminCreateZone(selectedWhId, {
          code: zCode.trim(),
          name: zName.trim(),
          storageType: zType,
          maxCapacity: zCap,
          allowedCategoryIds: zCats,
        });
        notify(`Đã tạo khu vực ${created.code} trong kho.`);
        setShowZoneModal(null);
        await loadAll(selectedWhId, created.id);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : "Không thể lưu thông tin khu vực kho.");
    } finally {
      setBusy(false);
    }
  };

  const handleCreateBatchCells = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetZone = batchZoneId || activeZone?.id || "";
    if (!targetZone) return;
    setBusy(true);
    try {
      const created = await warehouseApi.adminCreateLocationsBatch(targetZone, {
        rackCode: rackCode.trim(),
        shelfCount,
        cellsPerShelf,
        capacityPerCell: cellCapacity,
      });
      notify(`Đã tạo hàng loạt ${created.length} ô lưu trữ.`);
      setShowBatchModal(false);
      await loadAll(selectedWhId, targetZone);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Không thể tạo hàng loạt ô lưu trữ.");
    } finally {
      setBusy(false);
    }
  };

  const handleToggleLocationStatus = async (loc: StorageLocationDTO) => {
    const nextStatus = loc.status === "UNAVAILABLE" ? "AVAILABLE" : "UNAVAILABLE";
    setBusy(true);
    try {
      await warehouseApi.adminUpdateLocationStatus(loc.id, { status: nextStatus });
      notify(`Đã cập nhật trạng thái ô ${loc.locationCode} thành "${LOCATION_STATUS_LABELS[nextStatus]}".`);
      await loadAll(selectedWhId, loc.zoneId);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Không thể cập nhật trạng thái ô.");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCellCapacity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editCellTarget) return;
    setBusy(true);
    try {
      const nextStatus =
        editCellTarget.status === "UNAVAILABLE"
          ? "UNAVAILABLE"
          : editCellTarget.currentOccupancy >= editCellCapacity
          ? "OCCUPIED"
          : "AVAILABLE";
      await warehouseApi.adminUpdateLocationStatus(editCellTarget.id, {
        status: nextStatus,
        capacity: editCellCapacity,
        notes: editCellNotes.trim() || undefined,
      });
      notify(`Đã cập nhật sức chứa ô ${editCellTarget.locationCode} thành ${editCellCapacity}.`);
      setEditCellTarget(null);
      await loadAll(selectedWhId, editCellTarget.zoneId);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Không thể cập nhật sức chứa ô lưu trữ.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="wms-shell">
      {/* 1. Real WMS-Scoped KPI Strip */}
      <section aria-label="Chỉ số cấu hình kho lưu ký WMS" className="wms-kpi-strip">
        <div className="wms-kpi-tile">
          <span className="wms-kpi-label">Kho đang hoạt động</span>
          <strong className="wms-kpi-value" style={{ color: "var(--washi-emerald)" }}>
            {wmsKpis.activeWh}
          </strong>
          <span className="wms-kpi-sub">Bảo trì / ngưng: {wmsKpis.maintWh}</span>
        </div>
        <div className="wms-kpi-tile">
          <span className="wms-kpi-label">Tổng khu vực kho</span>
          <strong className="wms-kpi-value">{wmsKpis.totalZones}</strong>
          <span className="wms-kpi-sub">Phân vùng 15 danh mục + khu vận hành</span>
        </div>
        <div className="wms-kpi-tile">
          <span className="wms-kpi-label">Tổng ô lưu trữ</span>
          <strong className="wms-kpi-value">{wmsKpis.totalLocs}</strong>
          <span className="wms-kpi-sub">Ô tạm khóa: {wmsKpis.unavailableLocs}</span>
        </div>
        <div className="wms-kpi-tile">
          <span className="wms-kpi-label">Sức chứa khả dụng</span>
          <strong className="wms-kpi-value">{wmsKpis.totalCap}</strong>
          <span className="wms-kpi-sub">Đang lưu trữ: {wmsKpis.totalOcc} slot</span>
        </div>
      </section>

      {/* 2. Warehouse Selector & Primary Action Bar */}
      <section className="washi-ops-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: "1.02rem" }}>
              <Building2 size={16} aria-hidden="true" style={{ verticalAlign: "text-bottom", marginRight: 6 }} />
              Danh sách Kho lưu ký ({warehouses.length})
            </h2>
            <p style={{ margin: "3px 0 0", fontSize: "0.82rem", color: "var(--washi-ink-secondary)" }}>
              Chọn một kho để quản lý phân cấp Khu vực → Kệ/Tầng → Ô lưu trữ.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="washi-btn washi-btn-primary washi-btn-sm"
              disabled={busy}
              onClick={() => setShowCreateWhModal(true)}
            >
              <Plus size={14} aria-hidden="true" />
              <span>Tạo kho mới</span>
            </button>
            <button
              type="button"
              className="washi-btn washi-btn-outline washi-btn-sm"
              disabled={busy || !selectedWhId}
              onClick={openCreateZoneModal}
            >
              <Layers size={14} aria-hidden="true" />
              <span>Thêm khu vực</span>
            </button>
            <button
              type="button"
              className="washi-btn washi-btn-outline washi-btn-sm"
              disabled={busy || !matrix || matrix.zones.length === 0}
              onClick={() => {
                setBatchZoneId(activeZone?.id || matrix?.zones[0]?.id || "");
                setShowBatchModal(true);
              }}
            >
              <Grid3X3 size={14} aria-hidden="true" />
              <span>Tạo lô ô</span>
            </button>
            <button
              type="button"
              className="washi-btn washi-btn-ghost washi-btn-sm"
              disabled={loading}
              onClick={() => void loadAll(selectedWhId, selectedZoneId)}
            >
              <RefreshCw size={14} aria-hidden="true" />
              <span>Làm mới</span>
            </button>
          </div>
        </div>

        <div className="wms-admin-wh-grid">
          {warehouses.map((wh) => {
            const isSelected = wh.id === selectedWhId;
            return (
              <div
                key={wh.id}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                className="wms-kpi-tile"
                style={{
                  borderColor: isSelected ? "var(--washi-vermilion)" : undefined,
                  boxShadow: isSelected ? "0 0 0 1px var(--washi-vermilion)" : undefined,
                  cursor: "pointer",
                }}
                onClick={() => {
                  setCellPage(1);
                  void loadAll(wh.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setCellPage(1);
                    void loadAll(wh.id);
                  }
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                  <strong style={{ fontFamily: "var(--font-washi-mono)", fontSize: "0.9rem" }}>{wh.code}</strong>
                  <span className={`wms-pill ${wh.status === "ACTIVE" ? "wms-pill-success" : "wms-pill-warning"}`}>
                    {WAREHOUSE_STATUS_LABELS[wh.status] || wh.status}
                  </span>
                </div>
                <strong style={{ fontSize: "0.94rem" }}>{wh.name}</strong>
                <span className="wms-kpi-sub">
                  {wh.zoneCount} khu · {wh.locationCount} ô · Lấp đầy {wh.occupiedCapacity}/{wh.totalCapacity}
                </span>
                <div style={{ display: "flex", gap: 6, marginTop: 6 }} onClick={(e) => e.stopPropagation()}>
                  {wh.status === "ACTIVE" ? (
                    <button
                      type="button"
                      disabled={busy}
                      className="washi-btn washi-btn-outline washi-btn-sm"
                      onClick={() => void handleToggleWarehouseStatus(wh, "MAINTENANCE")}
                    >
                      Chuyển bảo trì
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      className="washi-btn washi-btn-primary washi-btn-sm"
                      onClick={() => void handleToggleWarehouseStatus(wh, "ACTIVE")}
                    >
                      Kích hoạt lại
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Hierarchical Master-Detail: Zones -> Paginated Storage Cells */}
      {matrix && (
        <section className="washi-ops-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <h3 style={{ margin: 0, fontSize: "1rem" }}>
              <Layers size={15} aria-hidden="true" style={{ verticalAlign: "text-bottom", marginRight: 6 }} />
              Phân khu &amp; Ô lưu trữ — {matrix.warehouse.code} ({matrix.zones.length} khu vực)
            </h3>
            <input
              type="search"
              className="washi-input"
              aria-label="Tìm khu vực hoặc danh mục kho"
              placeholder="Tìm mã khu, tên khu hoặc danh mục…"
              value={zoneSearch}
              onChange={(e) => setZoneSearch(e.target.value)}
              style={{ minWidth: 220, maxWidth: 300 }}
            />
          </div>

          <div className="wms-master-detail">
            {/* Master: Compact Zone Selector List */}
            <div className="wms-zone-master-list" role="listbox" aria-label="Danh sách khu vực trong kho">
              {filteredZones.length === 0 ? (
                <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--washi-ink-muted)", padding: 12 }}>
                  Không có khu vực nào khớp từ khóa.
                </p>
              ) : (
                filteredZones.map((z) => {
                  const isActive = activeZone?.id === z.id;
                  return (
                    <button
                      key={z.id}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      className={`wms-zone-master-item ${isActive ? "is-active" : ""}`}
                      onClick={() => {
                        setSelectedZoneId(z.id);
                        setCellPage(1);
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                        <strong style={{ fontFamily: "var(--font-washi-mono)", fontSize: "0.82rem" }}>
                          {z.code} — {z.name}
                        </strong>
                        <span className={`wms-pill ${z.occupiedCapacity > 0 ? "wms-pill-info" : "wms-pill-neutral"}`}>
                          {z.occupiedCapacity}/{z.totalCapacity}
                        </span>
                      </div>
                      <span style={{ fontSize: "0.75rem", color: "var(--washi-ink-secondary)" }}>
                        {z.allowedCategoryNames.length > 0 ? z.allowedCategoryNames.join(", ") : "Khu vận hành chung"} · {z.locations.length} ô
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {/* Detail: Selected Zone Summary & Paginated Storage Cells */}
            <div className="wms-zone-detail-pane">
              {!activeZone ? (
                <p style={{ margin: 0, color: "var(--washi-ink-muted)", fontSize: "0.86rem" }}>
                  Chọn một khu vực bên cạnh để xem chi tiết cấu hình kệ/tầng/ô.
                </p>
              ) : (
                <>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 10, paddingBottom: 10, borderBottom: "1px solid var(--washi-border-subtle)" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <strong style={{ fontFamily: "var(--font-washi-mono)", fontSize: "0.95rem" }}>{activeZone.code}</strong>
                        <strong style={{ fontSize: "0.98rem" }}>{activeZone.name}</strong>
                        <span className="wms-pill wms-pill-info">{STORAGE_TYPE_LABELS[activeZone.storageType]}</span>
                      </div>
                      <p style={{ margin: "4px 0 0", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>
                        Danh mục: <strong>{activeZone.allowedCategoryNames.length > 0 ? activeZone.allowedCategoryNames.join(", ") : "Khu vận hành chung"}</strong>{" "}
                        · Sức chứa ô/tối đa khu: <strong>{activeZone.totalCapacity}/{activeZone.maxCapacity}</strong> · Đang lưu: <strong>{activeZone.occupiedCapacity}</strong>
                      </p>
                    </div>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="washi-btn washi-btn-outline washi-btn-sm"
                        onClick={() => openEditZoneModal(activeZone)}
                      >
                        <Edit3 size={13} aria-hidden="true" />
                        <span>Sửa khu vực</span>
                      </button>
                      <button
                        type="button"
                        className="washi-btn washi-btn-primary washi-btn-sm"
                        onClick={() => {
                          setBatchZoneId(activeZone.id);
                          setShowBatchModal(true);
                        }}
                      >
                        <Plus size={13} aria-hidden="true" />
                        <span>Thêm lô ô</span>
                      </button>
                    </div>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                    <span style={{ fontSize: "0.82rem", color: "var(--washi-ink-secondary)" }}>
                      Danh sách ô lưu trữ ({filteredCells.length} ô)
                    </span>
                    <input
                      type="search"
                      className="washi-input"
                      aria-label="Tìm mã ô lưu trữ"
                      placeholder="Lọc mã ô (VD: R01-S01)…"
                      value={cellSearch}
                      onChange={(e) => {
                        setCellSearch(e.target.value);
                        setCellPage(1);
                      }}
                      style={{ minWidth: 180, maxWidth: 240 }}
                    />
                  </div>

                  {cellPagination.items.length === 0 ? (
                    <div style={{ padding: "18px 12px", textAlign: "center", color: "var(--washi-ink-muted)", fontSize: "0.85rem", border: "1px dashed var(--washi-border)", borderRadius: 8 }}>
                      Chưa có ô lưu trữ nào trong khu vực này.
                    </div>
                  ) : (
                    <div className="wms-cell-admin-list" role="list" aria-label="Danh sách ô lưu trữ">
                      {cellPagination.items.map((loc) => (
                        <div key={loc.id} role="listitem" className="wms-cell-admin-row">
                          <div className="wms-cell-admin-info">
                            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                              <strong style={{ fontFamily: "var(--font-washi-mono)", fontSize: "0.84rem", overflowWrap: "anywhere" }}>
                                {loc.locationCode}
                              </strong>
                              <span
                                className={`wms-pill ${
                                  loc.status === "UNAVAILABLE"
                                    ? "wms-pill-danger"
                                    : loc.currentOccupancy > 0
                                    ? "wms-pill-info"
                                    : "wms-pill-success"
                                }`}
                              >
                                {LOCATION_STATUS_LABELS[loc.status] || loc.status}
                              </span>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>
                              <span>Kệ/Tầng/Ô: <strong>{loc.rackCode} · {loc.shelfCode} · {loc.cellCode}</strong></span>
                              <span style={{ fontVariantNumeric: "tabular-nums" }}>
                                Lấp đầy: <strong>{loc.currentOccupancy}</strong> / {loc.capacity}
                              </span>
                            </div>
                          </div>
                          <div className="wms-cell-admin-actions">
                            <button
                              type="button"
                              disabled={busy}
                              className="washi-btn washi-btn-ghost washi-btn-sm"
                              style={{ whiteSpace: "nowrap" }}
                              onClick={() => {
                                setEditCellTarget(loc);
                                setEditCellCapacity(loc.capacity);
                                setEditCellNotes(loc.notes || "");
                              }}
                            >
                              Sửa sức chứa
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              className="washi-btn washi-btn-outline washi-btn-sm"
                              style={{ whiteSpace: "nowrap" }}
                              onClick={() => void handleToggleLocationStatus(loc)}
                            >
                              {loc.status === "UNAVAILABLE" ? (
                                <>
                                  <Unlock size={12} aria-hidden="true" />
                                  <span>Mở lại</span>
                                </>
                              ) : (
                                <>
                                  <Lock size={12} aria-hidden="true" />
                                  <span>Tạm khóa</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  <PageNavigation {...cellPagination} noun="ô lưu trữ" onChange={setCellPage} />
                </>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 4. WMS Audit Trail (distinct from global Admin audit_logs) */}
      <section className="washi-ops-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: "0.98rem" }}>
              <ShieldCheck size={15} aria-hidden="true" style={{ verticalAlign: "text-bottom", marginRight: 6 }} />
              Nhật ký Kiểm toán Kho WMS ({audits.length})
            </h3>
            <p style={{ margin: "2px 0 0", fontSize: "0.78rem", color: "var(--washi-ink-muted)" }}>
              Nguồn: bảng nhật ký hoạt động kho vật lý (warehouse_audit_events), tách biệt với Nhật ký Quản trị tài khoản.
            </p>
          </div>
        </div>
        <TableScroll className="washi-ops-table-wrap table-wrap">
          <table>
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Người thực hiện</th>
                <th>Sự kiện</th>
                <th>Tóm tắt</th>
              </tr>
            </thead>
            <tbody>
              {auditPagination.items.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: "center", color: "var(--washi-ink-muted)" }}>
                    Chưa có sự kiện kiểm toán kho nào.
                  </td>
                </tr>
              ) : (
                auditPagination.items.map((a) => (
                  <tr key={a.id}>
                    <td style={{ whiteSpace: "nowrap", fontSize: "0.8rem" }}>
                      {new Date(a.createdAt).toLocaleString("vi-VN")}
                    </td>
                    <td style={{ fontSize: "0.82rem" }}>
                      {a.actorName} ({a.actorRole === "OPERATIONS" ? "Vận hành Kho" : a.actorRole === "ADMIN" ? "Quản trị" : a.actorRole})
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <span className="wms-pill wms-pill-neutral">{AUDIT_EVENT_LABELS[a.eventType] || a.eventType}</span>
                    </td>
                    <td style={{ fontSize: "0.83rem" }}>{a.summary}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </TableScroll>
        <PageNavigation {...auditPagination} noun="sự kiện kiểm toán" onChange={setAuditPage} />
      </section>

      {/* Modal: Create Warehouse */}
      {showCreateWhModal && (
        <Modal title="Thêm kho lưu ký mới" onClose={() => setShowCreateWhModal(false)}>
          <form onSubmit={handleCreateWarehouse} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div className="wms-form-grid">
              <label className="wms-field">
                <span>Mã kho (VD: WH03) *</span>
                <input type="text" value={whCode} onChange={(e) => setWhCode(e.target.value)} required placeholder="WH03" />
              </label>
              <label className="wms-field">
                <span>Tên kho lưu ký *</span>
                <input type="text" value={whName} onChange={(e) => setWhName(e.target.value)} required placeholder="Kho Lưu Ký Chuyên Dụng C" />
              </label>
            </div>
            <label className="wms-field">
              <span>Nhãn khu vực hiển thị</span>
              <input type="text" value={whRegion} onChange={(e) => setWhRegion(e.target.value)} placeholder="Cụm kho trình diễn C (cấu hình mẫu)" />
            </label>
            <label className="wms-field">
              <span>Mô tả</span>
              <textarea rows={2} value={whDesc} onChange={(e) => setWhDesc(e.target.value)} placeholder="Phạm vi lưu trữ và bảo quản" />
            </label>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button type="button" className="washi-btn washi-btn-outline washi-btn-sm" onClick={() => setShowCreateWhModal(false)}>
                Hủy
              </button>
              <button type="submit" disabled={busy} className="washi-btn washi-btn-primary washi-btn-sm">
                Tạo kho hàng
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Create / Edit Zone with Searchable 15-Category Picker */}
      {showZoneModal && (
        <Modal
          title={showZoneModal === "edit" ? `Chỉnh sửa khu vực ${editingZone?.code}` : "Thêm khu vực / gian danh mục mới"}
          onClose={() => setShowZoneModal(null)}
        >
          <form onSubmit={handleSaveZone} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div className="wms-form-grid">
              <label className="wms-field">
                <span>Mã khu (VD: Z16) *</span>
                <input
                  type="text"
                  value={zCode}
                  onChange={(e) => setZCode(e.target.value)}
                  required
                  disabled={showZoneModal === "edit"}
                  placeholder="Z16"
                />
              </label>
              <label className="wms-field">
                <span>Tên khu vực *</span>
                <input type="text" value={zName} onChange={(e) => setZName(e.target.value)} required placeholder="Khu Sưu Tầm Đặc Biệt" />
              </label>
              <label className="wms-field">
                <span>Loại lưu trữ</span>
                <select value={zType} onChange={(e) => setZType(e.target.value as StorageType)}>
                  {(Object.keys(STORAGE_TYPE_LABELS) as StorageType[]).map((k) => (
                    <option key={k} value={k}>
                      {STORAGE_TYPE_LABELS[k]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="wms-field">
                <span>Giới hạn sức chứa tối đa khu</span>
                <input type="number" min={1} max={10000} value={zCap} onChange={(e) => setZCap(Number(e.target.value))} required />
              </label>
            </div>
            <div className="wms-field">
              <span>Danh mục được phép lưu trữ ({zCats.length} đã chọn)</span>
              <input
                type="search"
                aria-label="Tìm danh mục sản phẩm"
                placeholder="Tìm trong 15 danh mục…"
                value={catSearch}
                onChange={(e) => setCatSearch(e.target.value)}
                style={{ marginBottom: 6 }}
              />
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 6, maxHeight: 160, overflowY: "auto", padding: 8, background: "#fff", borderRadius: 6, border: "1px solid var(--washi-border)" }}>
                {filteredCategories.map((c) => {
                  const checked = zCats.includes(c.id);
                  return (
                    <label key={c.id} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.8rem", cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => setZCats((prev) => (checked ? prev.filter((x) => x !== c.id) : [...prev, c.id]))}
                      />
                      <span>{c.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button type="button" className="washi-btn washi-btn-outline washi-btn-sm" onClick={() => setShowZoneModal(null)}>
                Hủy
              </button>
              <button type="submit" disabled={busy} className="washi-btn washi-btn-primary washi-btn-sm">
                {showZoneModal === "edit" ? "Lưu thay đổi" : "Tạo khu vực mới"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Batch Create Rack/Shelves/Cells */}
      {showBatchModal && matrix && (
        <Modal title="Tạo hàng loạt kệ / tầng / ô lưu trữ" onClose={() => setShowBatchModal(false)}>
          <form onSubmit={handleCreateBatchCells} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <label className="wms-field">
              <span>Khu vực đích</span>
              <select value={batchZoneId} onChange={(e) => setBatchZoneId(e.target.value)} required>
                {matrix.zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.code} — {z.name} (Hiện dùng {z.totalCapacity}/{z.maxCapacity} sức chứa khu)
                  </option>
                ))}
              </select>
            </label>
            <div className="wms-form-grid">
              <label className="wms-field">
                <span>Mã kệ (VD: R02)</span>
                <input type="text" value={rackCode} onChange={(e) => setRackCode(e.target.value)} required />
              </label>
              <label className="wms-field">
                <span>Số tầng</span>
                <input type="number" min={1} max={10} value={shelfCount} onChange={(e) => setShelfCount(Number(e.target.value))} required />
              </label>
              <label className="wms-field">
                <span>Số ô mỗi tầng</span>
                <input type="number" min={1} max={10} value={cellsPerShelf} onChange={(e) => setCellsPerShelf(Number(e.target.value))} required />
              </label>
              <label className="wms-field">
                <span>Sức chứa mỗi ô</span>
                <input type="number" min={1} max={50} value={cellCapacity} onChange={(e) => setCellCapacity(Number(e.target.value))} required />
              </label>
            </div>
            <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>
              Dự kiến sinh <strong>{shelfCount * cellsPerShelf}</strong> ô mới (tổng +{shelfCount * cellsPerShelf * cellCapacity} sức chứa). Hệ thống tự động chặn nếu vượt giới hạn tối đa của khu vực.
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button type="button" className="washi-btn washi-btn-outline washi-btn-sm" onClick={() => setShowBatchModal(false)}>
                Hủy
              </button>
              <button type="submit" disabled={busy || !batchZoneId} className="washi-btn washi-btn-primary washi-btn-sm">
                Sinh {shelfCount * cellsPerShelf} ô lưu trữ
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Edit Single Cell Capacity */}
      {editCellTarget && (
        <Modal title={`Cập nhật ô lưu trữ · ${editCellTarget.locationCode}`} onClose={() => setEditCellTarget(null)}>
          <form onSubmit={handleSaveCellCapacity} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <p style={{ margin: 0, fontSize: "0.83rem", color: "var(--washi-ink-secondary)" }}>
              Hiện đang lưu trữ <strong>{editCellTarget.currentOccupancy}</strong> hiện vật. Không thể giảm sức chứa xuống thấp hơn số lượng hiện vật đang lưu.
            </p>
            <label className="wms-field">
              <span>Sức chứa mới</span>
              <input
                type="number"
                min={Math.max(1, editCellTarget.currentOccupancy)}
                max={100}
                value={editCellCapacity}
                onChange={(e) => setEditCellCapacity(Number(e.target.value))}
                required
              />
            </label>
            <label className="wms-field">
              <span>Ghi chú quản trị</span>
              <input type="text" value={editCellNotes} onChange={(e) => setEditCellNotes(e.target.value)} placeholder="Tùy chọn" />
            </label>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button type="button" className="washi-btn washi-btn-outline washi-btn-sm" onClick={() => setEditCellTarget(null)}>
                Hủy
              </button>
              <button type="submit" disabled={busy} className="washi-btn washi-btn-primary washi-btn-sm">
                Lưu cập nhật
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
