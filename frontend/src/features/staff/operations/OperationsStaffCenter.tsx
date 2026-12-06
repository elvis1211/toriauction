import { TableScroll } from "../../../shared/ui/TableScroll";
import { StatusBadge } from "../../../shared/ui";
import { paginate } from "../../../shared/presentation/pagination";
import { PageNavigation } from "../../../shared/ui/PageNavigation";
import { InventoryThumbnail } from "../../../components/common/InventoryThumbnail";
import {
  mapAuctionStatus,
  mapOrderShipping,
  mapOrderStatus,
  mapPaymentStatus,
  mapReturnLifecycleStatus,
  mapTaskTypeLabel,
  shippingCarrierLabel,
} from "../../../shared/presentation/statusMapper";
import { useState, useEffect, useCallback } from "react";
import { useLab, useUser } from "../../../lab/store";
import { Badge, money, PageHead, Modal } from "../../../lab/ui";
import { sprintBApi, type StaffTaskDTO, type ProductResponseDTO, type CategoryDTO } from "../../../services/api/sprintBApi";
import { sprintCApi, type ConsignmentResponseDTO } from "../../../services/api/sprintCApi";
import { orderApi, resolveOrderCode, type OrderResponseDTO, type ProviderStatusDTO, type ReturnResponseDTO } from "../../../services/api/orderApi";
import {
  AUDIT_EVENT_LABELS,
  CUSTODY_LABELS,
  INSPECTION_LABELS,
  OUTBOUND_STATUS_LABELS,
  OUTBOUND_TYPE_LABELS,
  RECONCILIATION_STATUS_LABELS,
  RECONCILIATION_TYPE_LABELS,
  warehouseApi,
  type AuditEventDTO,
  type EligibleOutboundItemDTO,
  type InventoryItemSummaryDTO,
  type ReconciliationDTO,
  type ReconciliationStatus,
  type WarehouseMatrixDTO,
  type WarehouseSummaryDTO,
} from "../../../services/api/warehouseApi";
import { MOCK_MODE } from "../../../lab/services/labService";
import { WarehouseMatrixView } from "./warehouse/WarehouseMatrixView";
import { WarehouseItemDetailModal } from "./warehouse/WarehouseItemDetailModal";
import "./warehouse/warehouse-wms.css";

type OpsTab = "matrix" | "warehouse" | "inventory" | "reconcile" | "shipping" | "returns" | "tasks";

export function OperationsStaffCenter() {
  const { notify } = useLab();
  const u = useUser();

  const [tab, setTab] = useState<OpsTab>("matrix");
  const [consignments, setConsignments] = useState<ConsignmentResponseDTO[]>([]);
  const [orders, setOrders] = useState<OrderResponseDTO[]>([]);
  const orderById = new Map(orders.map((order) => [order.id, order]));
  const [returnsList, setReturnsList] = useState<ReturnResponseDTO[]>([]);
  const [tasks, setTasks] = useState<StaffTaskDTO[]>([]);
  const [productsById, setProductsById] = useState<Record<string, ProductResponseDTO>>({});
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [providerStatus, setProviderStatus] = useState<ProviderStatusDTO | null>(null);
  const [loading, setLoading] = useState<boolean>(!MOCK_MODE);
  const [loadError, setLoadError] = useState(false);
  const [workingId, setWorkingId] = useState<string | null>(null);

  // WMS state
  const [warehouses, setWarehouses] = useState<WarehouseSummaryDTO[]>([]);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>("");
  const [matrix, setMatrix] = useState<WarehouseMatrixDTO | null>(null);
  const [matrixCategoryFilter, setMatrixCategoryFilter] = useState<string>("");
  const [matrixSearch, setMatrixSearch] = useState<string>("");
  const [inventoryItems, setInventoryItems] = useState<InventoryItemSummaryDTO[]>([]);
  const [inventoryQuickFilter, setInventoryQuickFilter] = useState<string>("ALL");
  const [inventorySearch, setInventorySearch] = useState<string>("");
  const [inventoryPage, setInventoryPage] = useState<number>(1);
  const INVENTORY_PAGE_SIZE = 12;
  const [reconciliations, setReconciliations] = useState<ReconciliationDTO[]>([]);
  const [outboundQueue, setOutboundQueue] = useState<EligibleOutboundItemDTO[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEventDTO[]>([]);
  const [activeItemDetailId, setActiveItemDetailId] = useState<string | null>(null);

  // Warehouse receipt / inbound modal
  const [receiptTarget, setReceiptTarget] = useState<ConsignmentResponseDTO | null>(null);
  const [conditionGrade, setConditionGrade] = useState("GRADE_A");
  const [conditionNotes, setConditionNotes] = useState("");
  const [accessoriesNotes, setAccessoriesNotes] = useState("");
  const [packagingCondition, setPackagingCondition] = useState("Nguyên vẹn");
  const [receivedQuantity, setReceivedQuantity] = useState(1);
  const [serialNumber, setSerialNumber] = useState("");
  const [hasDiscrepancy, setHasDiscrepancy] = useState(false);
  const [discrepancyNotes, setDiscrepancyNotes] = useState("");
  const [intakeEvidenceUrl, setIntakeEvidenceUrl] = useState("");
  const [intakeTargetLocationId, setIntakeTargetLocationId] = useState("");
  const [modalError, setModalError] = useState("");

  // Reconciliation resolution modal
  const [resolveTarget, setResolveTarget] = useState<ReconciliationDTO | null>(null);
  const [resolveStatus, setResolveStatus] = useState<ReconciliationStatus>("RESOLVED");
  const [resolveNotes, setResolveNotes] = useState("");
  const [resolveClearFlag, setResolveClearFlag] = useState(true);

  // Strict separation of duties: only OPERATIONS group members can mutate physical warehouse custody
  const hasOperationsMutate = Boolean(u?.groups && u.groups.includes("OPERATIONS"));

  const loadMatrix = useCallback(async (whId: string, catId: string, search: string) => {
    if (MOCK_MODE) return;
    try {
      const m = await warehouseApi.getMatrix({
        warehouseId: whId || undefined,
        categoryId: catId || undefined,
        search: search || undefined,
      });
      setMatrix(m);
      if (!whId && m.warehouse?.id) {
        setSelectedWarehouseId(m.warehouse.id);
      }
    } catch {
      // handled in parent banner
    }
  }, []);

  const loadData = useCallback(async () => {
    if (MOCK_MODE) return;
    setLoading(true);
    setLoadError(false);
    try {
      const [consRes, ordRes, retRes, taskRes, provRes, whRes, catRes, invRes, recRes, outRes, audRes] =
        await Promise.allSettled([
          sprintCApi.staffGetConsignmentRequests(),
          orderApi.staffGetSupportOrders(),
          orderApi.staffGetSupportReturns(),
          sprintBApi.getStaffGroupTasks("OPERATIONS"),
          orderApi.getProviderStatus(),
          warehouseApi.listWarehouses(),
          sprintBApi.getCategories(),
          warehouseApi.searchItems({ page: 0, size: 100 }),
          warehouseApi.listReconciliations(false),
          warehouseApi.getOutboundQueue(),
          warehouseApi.getAuditEvents({ page: 0, size: 30 }),
        ]);

      setLoadError([consRes, ordRes, retRes, taskRes, whRes].some((result) => result.status === "rejected"));
      if (provRes.status === "fulfilled" && provRes.value?.data) setProviderStatus(provRes.value.data);
      if (catRes.status === "fulfilled") setCategories(catRes.value);
      if (whRes.status === "fulfilled") {
        setWarehouses(whRes.value);
        const targetWh = selectedWarehouseId || whRes.value[0]?.id || "";
        if (targetWh) {
          setSelectedWarehouseId(targetWh);
          await loadMatrix(targetWh, matrixCategoryFilter, matrixSearch);
        }
      }
      if (invRes.status === "fulfilled") setInventoryItems(invRes.value.content);
      if (recRes.status === "fulfilled") setReconciliations(recRes.value);
      if (outRes.status === "fulfilled") setOutboundQueue(outRes.value);
      if (audRes.status === "fulfilled") setAuditEvents(audRes.value.content);

      if (consRes.status === "fulfilled") {
        setConsignments(consRes.value);
        const ids = Array.from(new Set(consRes.value.map((c) => c.productId).filter(Boolean)));
        if (ids.length > 0) {
          const prods = await Promise.allSettled(ids.map((id) => sprintBApi.getProductDetails(id)));
          const next: Record<string, ProductResponseDTO> = {};
          prods.forEach((r, i) => {
            if (r.status === "fulfilled") next[ids[i]] = r.value;
          });
          setProductsById((prev) => ({ ...prev, ...next }));
        }
      }
      if (ordRes.status === "fulfilled") setOrders(Array.isArray(ordRes.value) ? ordRes.value : ordRes.value?.data || []);
      if (retRes.status === "fulfilled") setReturnsList(Array.isArray(retRes.value) ? retRes.value : retRes.value?.data || []);
      if (taskRes.status === "fulfilled") setTasks(taskRes.value);
    } finally {
      setLoading(false);
    }
  }, [loadMatrix, matrixCategoryFilter, matrixSearch, selectedWarehouseId]);

  useEffect(() => {
    void loadData();
  }, []);

  useEffect(() => {
    if (selectedWarehouseId) {
      void loadMatrix(selectedWarehouseId, matrixCategoryFilter, matrixSearch);
    }
  }, [selectedWarehouseId, matrixCategoryFilter, matrixSearch, loadMatrix]);

  const premiumConsignments = consignments.filter((c) => c.serviceType === "PREMIUM");
  const awaitingIntake = premiumConsignments.filter(
    (c) => !c.physicalCustody && !c.warehouseReceiptStatus && c.feePolicyStatus === "PAID" && c.status === "FEE_PAID" && c.inboundTrackingNumber,
  );
  const premiumOrders = orders.filter((o) => o.orderType === "PREMIUM_AUCTION");
  const operationsReturns = returnsList.filter((r) => r.recipientType === "OPERATIONS");
  const openDiscrepancies = reconciliations.filter(
    (r) => r.status === "DISCREPANCY_OPEN" || r.status === "REINSPECTION_REQUESTED" || r.status === "INVESTIGATION_FLAGGED",
  );

  const filteredInventory = inventoryItems.filter((item) => {
    const q = inventorySearch.trim().toLowerCase();
    const matchSearch =
      !q ||
      item.productName.toLowerCase().includes(q) ||
      (item.locationCode || "").toLowerCase().includes(q) ||
      item.sellerName.toLowerCase().includes(q) ||
      (item.serialNumber || "").toLowerCase().includes(q);
    if (!matchSearch) return false;
    if (inventoryQuickFilter === "STORED") return item.custodyStatus === "STORED";
    if (inventoryQuickFilter === "RECEIVED") return item.custodyStatus === "RECEIVED";
    if (inventoryQuickFilter === "SCHEDULED_AUCTION") return item.auctionStatus === "SCHEDULED";
    if (inventoryQuickFilter === "LIVE_AUCTION") return item.auctionStatus === "LIVE";
    if (inventoryQuickFilter === "ATTENTION") {
      return (
        item.inspectionStatus === "QUARANTINED" ||
        item.inspectionStatus === "DISCREPANCY_DETECTED" ||
        item.inspectionStatus === "REINSPECTION_REQUIRED"
      );
    }
    if (inventoryQuickFilter === "RELEASED") return item.custodyStatus === "RELEASED";
    if (inventoryQuickFilter === "RETURNED") {
      return item.custodyStatus === "RETURNED" || item.custodyStatus === "RETURNED_TO_SELLER";
    }
    return true;
  });
  const inventoryPagination = paginate(filteredInventory, inventoryPage, INVENTORY_PAGE_SIZE);

  const handleCreateReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receiptTarget || workingId) return;
    if (hasDiscrepancy && !discrepancyNotes.trim()) {
      setModalError("Hãy mô tả sai khác trước khi lưu biên bản.");
      return;
    }
    if (!conditionNotes.trim()) {
      setModalError("Vui lòng ghi nhận tình trạng thực tế của hiện vật.");
      return;
    }
    setWorkingId(receiptTarget.id);
    setModalError("");
    try {
      const detail = await warehouseApi.receiveInbound(receiptTarget.id, {
        conditionGrade,
        conditionNotes: conditionNotes.trim(),
        accessoriesNotes: accessoriesNotes.trim() || undefined,
        packagingCondition: packagingCondition.trim() || undefined,
        receivedQuantity: Math.max(1, receivedQuantity),
        serialNumber: serialNumber.trim() || undefined,
        hasDiscrepancy,
        discrepancyNotes: hasDiscrepancy ? discrepancyNotes.trim() : undefined,
        targetLocationId: intakeTargetLocationId || undefined,
        evidence: intakeEvidenceUrl.trim()
          ? [{ evidenceType: "INBOUND_PACKAGING", fileUrl: intakeEvidenceUrl.trim(), caption: "Ảnh nghiệm thu nhập kho", sellerVisible: true }]
          : undefined,
      });
      notify(
        hasDiscrepancy
          ? "Đã ghi nhận sai khác. Hồ sơ đang tạm giữ & đánh dấu sai lệch kho."
          : `Đã tiếp nhận hiện vật nhập kho${detail.item.locationCode ? ` tại ô ${detail.item.locationCode}` : ""}.`,
      );
      setReceiptTarget(null);
      await loadData();
    } catch (err) {
      setModalError((err instanceof Error ? err.message : "") || "Không thể lập biên bản nhập kho.");
    } finally {
      setWorkingId(null);
    }
  };

  const handleResolveReconciliation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolveTarget || resolveNotes.trim().length < 5) {
      setModalError("Vui lòng nhập ghi chú xử lý tối thiểu 5 ký tự.");
      return;
    }
    setWorkingId(resolveTarget.id);
    setModalError("");
    try {
      await warehouseApi.resolveReconciliation(resolveTarget.id, {
        status: resolveStatus,
        resolutionNotes: resolveNotes.trim(),
        clearItemDiscrepancy: resolveClearFlag,
      });
      notify("Đã cập nhật kết quả xử lý sai lệch kiểm kê.");
      setResolveTarget(null);
      setResolveNotes("");
      await loadData();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Không thể xử lý sai lệch.");
    } finally {
      setWorkingId(null);
    }
  };

  const handlePrepareOutbound = async (entry: EligibleOutboundItemDTO) => {
    setWorkingId(entry.inventoryItemId);
    try {
      await warehouseApi.prepareOutbound(entry.inventoryItemId, {
        outboundType: entry.suggestedOutboundType,
        orderId: entry.orderId || undefined,
        conditionRecheckPassed: true,
        notes: "Đã tái kiểm tra hiện trạng vật lý trước khi lấy hàng xuất kho.",
      });
      notify(`Đã tạo phiếu chuẩn bị xuất kho cho ${entry.productName}.`);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Không thể khởi tạo phiếu xuất kho.");
    } finally {
      setWorkingId(null);
    }
  };

  const handlePackOutbound = async (outboundId: string) => {
    setWorkingId(outboundId);
    try {
      await warehouseApi.markOutboundPacked(outboundId, { notes: "Đã hoàn tất đóng gói chống sốc chuẩn bảo an." });
      notify("Đã xác nhận đóng gói kiện hàng xuất kho.");
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Không thể xác nhận đóng gói.");
    } finally {
      setWorkingId(null);
    }
  };

  const handleHandoverOutbound = async (outboundId: string, trackingRef?: string | null) => {
    setWorkingId(outboundId);
    try {
      await warehouseApi.completeOutboundHandover(outboundId, {
        handoverReference: trackingRef || undefined,
        notes: "Đã bàn giao xuất kho và giải phóng ô lưu trữ.",
      });
      notify("Đã hoàn tất bàn giao xuất kho và giải phóng ô lưu trữ.");
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Không thể hoàn tất bàn giao xuất kho.");
    } finally {
      setWorkingId(null);
    }
  };

  const handleConfirmOpsReturn = async (returnId: string) => {
    setWorkingId(returnId);
    try {
      await orderApi.confirmOperationsReturnReceipt(returnId);
      notify("Kho đã xác nhận nhận lại hàng hoàn và chuyển trạng thái cần tái kiểm định.");
      await loadData();
    } catch (err) {
      notify((err instanceof Error ? err.message : "") || "Không thể xác nhận nhận lại hàng hoàn.");
    } finally {
      setWorkingId(null);
    }
  };

  const updateTask = async (taskId: string, action: "claim" | "release") => {
    if (workingId) return;
    setWorkingId(taskId);
    try {
      if (action === "claim") await sprintBApi.claimTask(taskId);
      else await sprintBApi.releaseTask(taskId, "Trả lại hàng đợi");
      notify(action === "claim" ? "Đã nhận nhiệm vụ." : "Đã trả nhiệm vụ.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Không thể cập nhật nhiệm vụ.");
    } finally {
      await loadData();
      setWorkingId(null);
    }
  };

  const handleCreatePremiumShipment = async (o: OrderResponseDTO) => {
    setWorkingId(o.id);
    try {
      await orderApi.createOperationsShipmentLabel(o.id);
      notify(`Đã tạo vận đơn GHN cho đơn ${o.orderCode}.`);
      await loadData();
    } catch (err) {
      notify((err instanceof Error ? err.message : "") || "Không thể tạo vận đơn GHN.");
    } finally {
      setWorkingId(null);
    }
  };

  const handleSyncPremiumShipment = async (o: OrderResponseDTO) => {
    setWorkingId(o.id);
    try {
      await orderApi.syncOperationsShipment(o.id);
      notify(`Đã đồng bộ trạng thái GHN cho đơn ${o.orderCode}.`);
      await loadData();
    } catch (err) {
      notify((err instanceof Error ? err.message : "") || "Không thể đồng bộ trạng thái GHN.");
    } finally {
      setWorkingId(null);
    }
  };

  const ghnReady = Boolean(providerStatus?.ghn?.configured);

  // Eligible empty cells in current matrix matching the receipt target product category
  const matchingIntakeLocations = (() => {
    if (!receiptTarget || !matrix) return [];
    const prod = productsById[receiptTarget.productId];
    const catId = prod?.categoryId;
    return matrix.zones
      .filter((z) => z.active && (!catId || z.allowedCategoryIds.length === 0 || z.allowedCategoryIds.includes(catId)))
      .filter((z) => !["INBOUND_STAGING", "INSPECTION_AREA", "OUTBOUND_STAGING", "QUARANTINE_AREA"].includes(z.storageType))
      .flatMap((z) => z.locations)
      .filter((l) => (l.status === "AVAILABLE" || l.status === "RESERVED") && l.currentOccupancy < l.capacity);
  })();

  return (
    <main className="container section" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <PageHead
        eyebrow="HỆ THỐNG QUẢN LÝ KHO LƯU KÝ (WMS · OPERATIONS)"
        title="Kho lưu ký & Vận chuyển"
        description="Quản lý lưu ký vật lý ký gửi Premium theo ma trận khu vực danh mục, kiểm định bằng chứng, kiểm kê, điều chuyển nội bộ và xuất kho có kiểm soát."
        action={
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="washi-btn washi-btn-outline washi-btn-sm"
          >
            {loading ? "Đang tải..." : "Làm mới dữ liệu"}
          </button>
        }
      />

      {!hasOperationsMutate && (
        <div
          role="status"
          style={{
            padding: "10px 14px",
            borderRadius: "8px",
            background: "var(--washi-gold-soft)",
            border: "1px solid var(--washi-gold-border)",
            fontSize: "0.84rem",
            color: "var(--washi-ink)",
          }}
        >
          Chế độ giám sát chỉ đọc: tài khoản hiện tại không thuộc nhóm OPERATIONS nên các thao tác nhập kho, xếp ô, điều chuyển, kiểm kê và xuất kho vật lý được khóa theo nguyên tắc tách biệt nhiệm vụ.
        </div>
      )}

      <div
        style={{
          padding: "10px 14px",
          borderRadius: "8px",
          background: ghnReady ? "var(--washi-emerald-soft)" : "var(--washi-warm)",
          border: `1px solid ${ghnReady ? "var(--washi-emerald-border)" : "var(--washi-border)"}`,
          fontSize: "0.83rem",
          color: ghnReady ? "var(--washi-emerald)" : "var(--washi-ink-secondary)",
        }}
      >
        {ghnReady
          ? `GHN (${providerStatus?.ghn?.env === "production" ? "Production" : "Staging"}) đã sẵn sàng tạo vận đơn xuất kho Premium.`
          : "Vận chuyển GHN chưa được kích hoạt trên môi trường này. Các quy trình kho nội bộ (nhập kho, xếp ô, kiểm kê, đóng gói, bàn giao) vẫn vận hành đầy đủ."}
      </div>

      {loadError && <p role="alert" style={{ color: "var(--washi-vermilion)" }}>Không thể tải đầy đủ một số dữ liệu vận hành. Hãy thử làm mới.</p>}

      {premiumConsignments.some((c) => c.warehouseReceiptStatus === "ON_HOLD") && (
        <div
          role="status"
          style={{
            padding: "10px 14px",
            borderRadius: "8px",
            background: "var(--washi-vermilion-soft)",
            border: "1px solid var(--washi-vermilion-border)",
            fontSize: "0.84rem",
            color: "var(--washi-vermilion)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <span>
            Cảnh báo kho: Có{" "}
            <strong>{premiumConsignments.filter((c) => c.warehouseReceiptStatus === "ON_HOLD").length}</strong> hồ sơ ký gửi đang ở trạng thái{" "}
            <strong>Tạm giữ do sai khác</strong>.
          </span>
          <button
            type="button"
            className="washi-btn washi-btn-outline washi-btn-sm"
            onClick={() => setTab("warehouse")}
          >
            Xem danh sách tiếp nhận
          </button>
        </div>
      )}

      <nav aria-label="Phân hệ quản lý kho và vận hành" className="button-row" style={{ flexWrap: "wrap" }}>
        {(
          [
            ["matrix", "Ma trận kho", matrix?.warehouse?.occupiedCapacity ?? 0],
            ["warehouse", "Tiếp nhận ký gửi", awaitingIntake.length],
            ["inventory", "Kho lưu ký & Đấu giá", inventoryItems.length],
            ["reconcile", "Kiểm kê & Sai lệch", openDiscrepancies.length],
            ["shipping", "Xuất kho & Vận chuyển", outboundQueue.length + premiumOrders.length],
            ["returns", "Nhận hàng hoàn", operationsReturns.length],
            ["tasks", "Nhiệm vụ & Nhật ký", tasks.length],
          ] as const
        ).map(([key, label, count]) => (
          <button
            type="button"
            key={key}
            aria-pressed={tab === key}
            onClick={() => setTab(key)}
            style={{
              padding: "8px 14px",
              borderRadius: "6px",
              border: `1px solid ${tab === key ? "var(--washi-vermilion)" : "var(--washi-border)"}`,
              background: tab === key ? "var(--washi-warm)" : "var(--washi-card)",
              color: tab === key ? "var(--washi-ink)" : "var(--washi-ink-secondary)",
              fontWeight: 600,
              fontSize: "0.85rem",
              cursor: "pointer",
            }}
          >
            {label} ({count})
          </button>
        ))}
      </nav>

      {/* TAB 1: OVERVIEW & MATRIX */}
      {tab === "matrix" && (
        <WarehouseMatrixView
          warehouses={warehouses}
          selectedWarehouseId={selectedWarehouseId}
          onSelectWarehouse={setSelectedWarehouseId}
          matrix={matrix}
          categories={categories}
          categoryFilter={matrixCategoryFilter}
          onCategoryFilterChange={setMatrixCategoryFilter}
          searchQuery={matrixSearch}
          onSearchQueryChange={setMatrixSearch}
          onOpenItemDetail={(id) => setActiveItemDetailId(id)}
        />
      )}

      {/* TAB 2: INBOUND RECEIVING */}
      {tab === "warehouse" && (
        <section className="panel" style={{ padding: "20px", background: "var(--washi-card)", border: "1px solid var(--washi-border)", borderRadius: "10px" }}>
          <h3 style={{ margin: "0 0 12px", fontSize: "1rem" }}>Tiếp nhận nhập kho ký gửi Premium</h3>
          <TableScroll className="table-wrap" style={{ overflowX: "auto" }} pinActions>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--washi-border)", background: "var(--washi-warm)" }}>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Hiện vật</th>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Vận đơn gửi kho</th>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>Trạng thái ký gửi &amp; Kho</th>
                  <th style={{ padding: "12px 14px", fontSize: "0.8rem", color: "var(--washi-ink-secondary)", textAlign: "right" }}>Nghiệm thu</th>
                </tr>
              </thead>
              <tbody>
                {premiumConsignments.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ padding: "32px", textAlign: "center", color: "var(--washi-ink-muted)" }}>
                      Không có hiện vật ký gửi lưu kho nào.
                    </td>
                  </tr>
                ) : (
                  premiumConsignments.map((c) => {
                    const prod = productsById[c.productId];
                    const linkedInv = inventoryItems.find((it) => it.consignmentRequestId === c.id);
                    return (
                      <tr key={c.id} style={{ borderBottom: "1px solid var(--washi-warm)" }}>
                        <td style={{ padding: "12px 14px" }}>
                          <strong style={{ color: "var(--washi-ink)" }}>{prod?.name || `Hiện vật #${c.productId.slice(0, 8)}`}</strong>
                          <div style={{ fontSize: "0.78rem", color: "var(--washi-ink-secondary)" }}>
                            {prod?.serial ? `Serial: ${prod.serial}` : "Chưa khai báo serial"}
                          </div>
                        </td>
                        <td style={{ padding: "12px 14px", fontSize: "0.85rem", color: "var(--washi-ink)" }}>
                          {c.inboundTrackingNumber ? `${c.inboundTrackingNumber} (${shippingCarrierLabel(c.inboundCarrier, c.inboundCarrier)})` : "Chưa gửi vận đơn"}
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                            <Badge value={c.status} />
                            {c.physicalCustody && <Badge value="VERIFIED_IN_VAULT" />}
                            {linkedInv?.locationCode && <span className="wms-pill wms-pill-info">{linkedInv.locationCode}</span>}
                            {c.warehouseReceiptStatus === "ON_HOLD" && <span className="wms-pill wms-pill-danger">Tạm giữ do sai khác</span>}
                          </div>
                        </td>
                        <td style={{ padding: "12px 14px", textAlign: "right" }}>
                          {!c.physicalCustody && !c.warehouseReceiptStatus ? (
                            <button
                              type="button"
                              disabled={!hasOperationsMutate || workingId === c.id || !awaitingIntake.includes(c)}
                              onClick={() => {
                                setReceiptTarget(c);
                                setSerialNumber(prod?.serial || "");
                                setConditionGrade("GRADE_A");
                                setConditionNotes("");
                                setAccessoriesNotes("");
                                setPackagingCondition("Nguyên vẹn");
                                setReceivedQuantity(1);
                                setHasDiscrepancy(false);
                                setDiscrepancyNotes("");
                                setIntakeEvidenceUrl("");
                                setIntakeTargetLocationId("");
                                setModalError("");
                              }}
                              className="washi-btn washi-btn-primary washi-btn-sm"
                            >
                              {c.feePolicyStatus !== "PAID" ? "Chờ xác nhận phí" : c.inboundTrackingNumber ? "Lập biên bản nhập kho" : "Chờ vận đơn"}
                            </button>
                          ) : linkedInv ? (
                            <button
                              type="button"
                              className="washi-btn washi-btn-outline washi-btn-sm"
                              onClick={() => setActiveItemDetailId(linkedInv.id)}
                            >
                              Mở hồ sơ kho
                            </button>
                          ) : (
                            <span style={{ fontSize: "0.82rem", color: "var(--washi-emerald)" }}>Đã có biên bản</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </TableScroll>
        </section>
      )}

      {/* TAB 3: STORED INVENTORY & AUCTION TRACKING */}
      {tab === "inventory" && (
        <section className="panel" style={{ padding: "20px", background: "var(--washi-card)", border: "1px solid var(--washi-border)", borderRadius: "10px", display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {(
                [
                  ["ALL", "Tất cả"],
                  ["STORED", "Đang lưu kho"],
                  ["RECEIVED", "Chờ xếp ô"],
                  ["SCHEDULED_AUCTION", "Chờ đấu giá"],
                  ["LIVE_AUCTION", "Đang đấu giá"],
                  ["ATTENTION", "Cần chú ý / Cách ly"],
                  ["RELEASED", "Đã xuất kho"],
                  ["RETURNED", "Hàng hoàn / Trả NB"],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  className={`washi-btn washi-btn-sm ${inventoryQuickFilter === k ? "washi-btn-primary" : "washi-btn-outline"}`}
                  onClick={() => {
                    setInventoryQuickFilter(k);
                    setInventoryPage(1);
                  }}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <input
              type="search"
              className="washi-input"
              aria-label="Tìm hiện vật trong kho"
              placeholder="Tìm tên sản phẩm, mã vị trí, serial…"
              value={inventorySearch}
              onChange={(e) => {
                setInventorySearch(e.target.value);
                setInventoryPage(1);
              }}
              style={{ minWidth: 220, maxWidth: 320 }}
            />
          </div>

          <TableScroll className="table-wrap" pinActions>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--washi-border)", background: "var(--washi-warm)" }}>
                  <th style={{ padding: "10px 12px", fontSize: "0.8rem" }}>Hiện vật &amp; Danh mục</th>
                  <th style={{ padding: "10px 12px", fontSize: "0.8rem" }}>Vị trí ô kho</th>
                  <th style={{ padding: "10px 12px", fontSize: "0.8rem" }}>Lưu ký / Kiểm định</th>
                  <th style={{ padding: "10px 12px", fontSize: "0.8rem" }}>Đấu giá / Đơn hàng</th>
                  <th style={{ padding: "10px 12px", fontSize: "0.8rem", textAlign: "right" }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {inventoryPagination.items.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: "28px", textAlign: "center", color: "var(--washi-ink-muted)" }}>
                      Chưa có hiện vật lưu kho nào khớp bộ lọc.
                    </td>
                  </tr>
                ) : (
                  inventoryPagination.items.map((item) => (
                    <tr key={item.id} style={{ borderBottom: "1px solid var(--washi-warm)" }}>
                      <td style={{ padding: "10px 12px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <InventoryThumbnail src={item.productImageUrl ?? undefined} name={item.productName} />
                          <div style={{ minWidth: 0 }}>
                            <strong style={{ display: "block", fontSize: "0.88rem" }}>{item.productName}</strong>
                            <small style={{ color: "var(--washi-ink-secondary)" }}>
                              {item.categoryName} · {item.sellerName} · SL thực tế: {item.physicalQuantity}
                            </small>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        {item.locationCode ? (
                          <code style={{ fontWeight: 700, fontSize: "0.8rem" }}>{item.locationCode}</code>
                        ) : (
                          <span className="wms-pill wms-pill-warning">Chưa xếp ô</span>
                        )}
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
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
                        </div>
                      </td>
                      <td style={{ padding: "10px 12px", fontSize: "0.82rem" }}>
                        {item.auctionStatus ? (
                          <div>Đấu giá: <strong>{mapAuctionStatus(item.auctionStatus).label}</strong></div>
                        ) : (
                          <div style={{ color: "var(--washi-ink-muted)" }}>Chưa lên lịch</div>
                        )}
                        {item.orderStatus && (
                          <div style={{ color: "var(--washi-ink-secondary)" }}>
                            Đơn: {mapOrderStatus(item.orderStatus).label} ({mapPaymentStatus(item.paymentStatus).label})
                          </div>
                        )}
                      </td>
                      <td style={{ padding: "10px 12px", textAlign: "right" }}>
                        <button
                          type="button"
                          className="washi-btn washi-btn-primary washi-btn-sm"
                          onClick={() => setActiveItemDetailId(item.id)}
                        >
                          Chi tiết &amp; Thao tác
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </TableScroll>
          <PageNavigation {...inventoryPagination} noun="hiện vật kho" onChange={setInventoryPage} />
        </section>
      )}

      {/* TAB 4: RECONCILIATION & DISCREPANCIES */}
      {tab === "reconcile" && (
        <section className="panel" style={{ padding: "20px", background: "var(--washi-card)", border: "1px solid var(--washi-border)", borderRadius: "10px" }}>
          <h3 style={{ margin: "0 0 6px", fontSize: "1rem" }}>Biên bản kiểm kê &amp; Xử lý sai lệch kho</h3>
          <p style={{ margin: "0 0 12px", fontSize: "0.81rem", color: "var(--washi-ink-secondary)" }}>
            Tách bạch rõ số liệu ghi nhận tại thời điểm kiểm kê lịch sử với trạng thái hiện tại của vật phẩm trong kho.
          </p>
          <TableScroll className="table-wrap" pinActions>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--washi-border)", background: "var(--washi-warm)" }}>
                  <th style={{ padding: "10px 12px", fontSize: "0.8rem" }}>Hiện vật &amp; Vị trí lúc kiểm</th>
                  <th style={{ padding: "10px 12px", fontSize: "0.8rem", whiteSpace: "nowrap" }}>Lúc kiểm kê (Dự kiến / Đếm)</th>
                  <th style={{ padding: "10px 12px", fontSize: "0.8rem" }}>Hiện trạng kho hiện tại</th>
                  <th style={{ padding: "10px 12px", fontSize: "0.8rem" }}>Loại sai lệch &amp; Kết luận xử lý</th>
                  <th style={{ padding: "10px 12px", fontSize: "0.8rem", whiteSpace: "nowrap" }}>Trạng thái</th>
                  <th style={{ padding: "10px 12px", fontSize: "0.8rem", textAlign: "right", whiteSpace: "nowrap" }}>Xử lý</th>
                </tr>
              </thead>
              <tbody>
                {reconciliations.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: "28px", textAlign: "center", color: "var(--washi-ink-muted)" }}>
                      Chưa có phiếu kiểm kê nào. Mở chi tiết hiện vật để lập phiếu kiểm kê.
                    </td>
                  </tr>
                ) : (
                  reconciliations.map((r) => (
                    <tr key={r.id} style={{ borderBottom: "1px solid var(--washi-warm)" }}>
                      <td style={{ padding: "10px 12px" }}>
                        <strong>{r.productName}</strong>
                        <div style={{ fontSize: "0.78rem", color: "var(--washi-ink-secondary)" }}>
                          Ô lúc kiểm: <code>{r.locationCode || "—"}</code> · Kiểm bởi {r.verifiedByName}
                        </div>
                      </td>
                      <td style={{ padding: "10px 12px", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", fontSize: "0.83rem" }}>
                        Dự kiến: {r.expectedQuantity} / Đếm: <strong>{r.countedQuantity}</strong>
                      </td>
                      <td style={{ padding: "10px 12px", fontSize: "0.8rem" }}>
                        <div>SL hiện tại: <strong>{r.currentPhysicalQuantity ?? "—"}</strong> · Ô: <code>{r.currentLocationCode || "—"}</code></div>
                        {r.currentInspectionStatus && (
                          <div style={{ color: "var(--washi-ink-secondary)" }}>
                            {INSPECTION_LABELS[r.currentInspectionStatus]}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: "10px 12px", fontSize: "0.82rem" }}>
                        <strong>{RECONCILIATION_TYPE_LABELS[r.discrepancyType] || r.discrepancyType}</strong>
                        {r.notes && <div style={{ color: "var(--washi-ink-secondary)" }}>Ghi nhận: {r.notes}</div>}
                        {r.resolutionNotes && (
                          <div style={{ color: "var(--washi-emerald)", marginTop: 2 }}>
                            <strong>Kết luận xử lý:</strong> {r.resolutionNotes}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: "10px 12px", whiteSpace: "nowrap" }}>
                        <span className={`wms-pill ${r.status === "VERIFIED" || r.status === "RESOLVED" ? "wms-pill-success" : "wms-pill-danger"}`}>
                          {RECONCILIATION_STATUS_LABELS[r.status] || r.status}
                        </span>
                      </td>
                      <td style={{ padding: "10px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
                        {(r.status === "DISCREPANCY_OPEN" || r.status === "REINSPECTION_REQUESTED" || r.status === "INVESTIGATION_FLAGGED") ? (
                          <button
                            type="button"
                            disabled={!hasOperationsMutate || workingId === r.id}
                            className="washi-btn washi-btn-primary washi-btn-sm"
                            onClick={() => {
                              setResolveTarget(r);
                              setResolveStatus("RESOLVED");
                              setResolveNotes("");
                              setResolveClearFlag(true);
                              setModalError("");
                            }}
                          >
                            Xử lý sai lệch
                          </button>
                        ) : (
                          <span style={{ fontSize: "0.8rem", color: "var(--washi-ink-muted)" }}>Đã đóng</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </TableScroll>
        </section>
      )}

      {/* TAB 5: OUTBOUND PREP & SHIPPING */}
      {tab === "shipping" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <section className="panel" style={{ padding: "20px", background: "var(--washi-card)", border: "1px solid var(--washi-border)", borderRadius: "10px" }}>
            <h3 style={{ margin: "0 0 12px", fontSize: "1rem" }}>Quy trình Xuất kho có kiểm soát (Pick → Pack → Handover)</h3>
            {outboundQueue.length === 0 ? (
              <p style={{ margin: 0, color: "var(--washi-ink-muted)", fontSize: "0.88rem" }}>
                Chưa có hiện vật lưu kho nào ở giai đoạn sẵn sàng xuất kho (đơn trúng đấu giá đã thanh toán hoặc xuất trả người bán).
              </p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {outboundQueue.map((entry) => (
                  <div
                    key={entry.inventoryItemId}
                    style={{
                      padding: 14,
                      borderRadius: 8,
                      background: "var(--washi-warm)",
                      border: "1px solid var(--washi-border)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 10,
                    }}
                  >
                    <div style={{ display: "flex", gap: 10, alignItems: "center", flex: "1 1 280px", minWidth: 0 }}>
                      <InventoryThumbnail src={entry.productImageUrl ?? undefined} name={entry.productName} />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                          <strong>{entry.productName}</strong>
                          {entry.locationCode && <span className="wms-pill wms-pill-info">{entry.locationCode}</span>}
                          {entry.activeOutboundRecord && (
                            <span className="wms-pill wms-pill-warning">
                              Phiếu xuất: {OUTBOUND_STATUS_LABELS[entry.activeOutboundRecord.status]}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: "0.82rem", color: "var(--washi-ink-secondary)", marginTop: 4 }}>
                          Loại xuất: <strong>{OUTBOUND_TYPE_LABELS[entry.suggestedOutboundType]}</strong> · Lưu ký: {CUSTODY_LABELS[entry.custodyStatus]} · Kiểm định:{" "}
                          {INSPECTION_LABELS[entry.inspectionStatus]}
                          {entry.orderStatus ? ` · Đơn: ${mapOrderStatus(entry.orderStatus).label} (${mapPaymentStatus(entry.paymentStatus).label})` : ""}
                        </div>
                        {entry.blockers.length > 0 && (
                          <div style={{ fontSize: "0.8rem", color: "var(--washi-vermilion)", marginTop: 4 }}>
                            Chặn xuất kho: {entry.blockers.join(" · ")}
                          </div>
                        )}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {!entry.activeOutboundRecord && (
                        <button
                          type="button"
                          disabled={!hasOperationsMutate || !entry.eligibleForOutbound || workingId === entry.inventoryItemId}
                          className="washi-btn washi-btn-primary washi-btn-sm"
                          onClick={() => void handlePrepareOutbound(entry)}
                        >
                          1. Lấy hàng &amp; Chuẩn bị xuất
                        </button>
                      )}
                      {entry.activeOutboundRecord?.status === "PICKING" && (
                        <button
                          type="button"
                          disabled={!hasOperationsMutate || workingId === entry.activeOutboundRecord.id}
                          className="washi-btn washi-btn-secondary washi-btn-sm"
                          onClick={() => void handlePackOutbound(entry.activeOutboundRecord!.id)}
                        >
                          2. Xác nhận đóng gói
                        </button>
                      )}
                      {entry.activeOutboundRecord &&
                        (entry.activeOutboundRecord.status === "PACKED" || entry.activeOutboundRecord.status === "HANDED_OVER") && (
                          <button
                            type="button"
                            disabled={!hasOperationsMutate || workingId === entry.activeOutboundRecord.id}
                            className="washi-btn washi-btn-primary washi-btn-sm"
                            onClick={() => void handleHandoverOutbound(entry.activeOutboundRecord!.id, entry.trackingCode)}
                          >
                            3. Bàn giao xuất kho
                          </button>
                        )}
                      {entry.activeOutboundRecord?.status === "RELEASED" && (
                        <span className="wms-pill wms-pill-success">Đã bàn giao xuất kho</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="panel" style={{ padding: "20px", background: "var(--washi-card)", border: "1px solid var(--washi-border)", borderRadius: "10px" }}>
            <h3 style={{ margin: "0 0 12px 0", fontSize: "1rem", color: "var(--washi-ink)" }}>
              Vận đơn GHN đơn đấu giá lưu kho (Premium)
            </h3>
            {premiumOrders.length === 0 ? (
              <div style={{ padding: "16px 0", color: "var(--washi-ink-muted)" }}>Chưa có đơn hàng Premium nào cần tạo vận đơn.</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {premiumOrders.map((o) => (
                  <div
                    key={o.id}
                    style={{
                      padding: "14px",
                      borderRadius: "6px",
                      background: "var(--washi-warm)",
                      border: "1px solid var(--washi-border)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "10px",
                    }}
                  >
                    <div>
                      <strong style={{ color: "var(--washi-ink)" }}>Đơn {o.orderCode}</strong> · {money(o.totalAmount)} · Người nhận: {o.recipientName}
                      <div style={{ fontSize: "0.8rem", color: "var(--washi-ink-secondary)", marginTop: "4px" }}>
                        Trạng thái: <Badge value={o.status} /> <StatusBadge visual={mapOrderShipping(o)} />
                        {o.trackingNumber ? ` · Mã vận đơn: ${o.trackingNumber}` : ""}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                      {o.status === "CONFIRMED" && o.shippingStatus === "NONE" && (
                        <button
                          type="button"
                          disabled={!hasOperationsMutate || workingId === o.id || !ghnReady}
                          onClick={() => void handleCreatePremiumShipment(o)}
                          className="washi-btn washi-btn-primary washi-btn-sm"
                        >
                          {ghnReady ? "Tạo vận đơn GHN" : "Chờ cấu hình GHN"}
                        </button>
                      )}
                      {o.trackingNumber && o.carrierCode === "GHN" && (
                        <button
                          type="button"
                          disabled={!hasOperationsMutate || workingId === o.id || !ghnReady}
                          onClick={() => void handleSyncPremiumShipment(o)}
                          className="washi-btn washi-btn-outline washi-btn-sm"
                        >
                          Đồng bộ GHN
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 6: RETURNS */}
      {tab === "returns" && (
        <section className="panel" style={{ padding: "20px", background: "var(--washi-card)", border: "1px solid var(--washi-border)", borderRadius: "10px" }}>
          <h3 style={{ margin: "0 0 12px 0", fontSize: "1rem", color: "var(--washi-ink)" }}>Xác nhận nhận hàng hoàn về kho</h3>
          {operationsReturns.length === 0 ? (
            <div style={{ padding: "24px", color: "var(--washi-ink-muted)" }}>Không có yêu cầu hoàn hàng nào gửi về kho.</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {operationsReturns.map((r) => (
                <div
                  key={r.id}
                  style={{
                    padding: "14px",
                    borderRadius: "6px",
                    background: "var(--washi-warm)",
                    border: "1px solid var(--washi-border)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "10px",
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <strong style={{ color: "var(--washi-ink)" }}>
                      Yêu cầu hoàn #{/^demo-return-/i.test(r.id) ? r.id.replace(/^demo-return-/i, "RET-") : r.id} · Đơn{" "}
                      {resolveOrderCode(orderById.get(r.orderId) ?? r.orderId)}
                    </strong>
                    <div style={{ fontSize: "0.83rem", color: "var(--washi-ink-secondary)", marginBottom: 6 }}>{r.description}</div>
                    <StatusBadge visual={mapReturnLifecycleStatus(r.status, r.recipientType || "OPERATIONS")} />
                  </div>
                  {r.status === "APPROVED" && (
                    <button
                      type="button"
                      disabled={!hasOperationsMutate || workingId === r.id}
                      onClick={() => void handleConfirmOpsReturn(r.id)}
                      className="washi-btn washi-btn-primary washi-btn-sm"
                    >
                      Xác nhận kho đã nhận hàng hoàn
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 7: TASKS & AUDIT */}
      {tab === "tasks" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <section className="panel" style={{ padding: "20px", background: "var(--washi-card)", border: "1px solid var(--washi-border)", borderRadius: "10px" }}>
            <h3 style={{ margin: "0 0 12px 0", fontSize: "1rem", color: "var(--washi-ink)" }}>Hàng đợi nhiệm vụ nhóm OPERATIONS</h3>
            {tasks.length === 0 ? (
              <div style={{ padding: "20px", color: "var(--washi-ink-muted)" }}>Chưa có nhiệm vụ nào trong hàng đợi OPERATIONS.</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {tasks.map((t) => (
                  <div
                    key={t.id}
                    style={{
                      padding: "12px",
                      borderRadius: "6px",
                      background: "var(--washi-warm)",
                      border: "1px solid var(--washi-border)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "10px",
                    }}
                  >
                    <div>
                      <strong>{mapTaskTypeLabel(t.taskType)}</strong>
                      <div style={{ fontSize: "0.8rem", color: "var(--washi-ink-secondary)" }}>
                        Tài nguyên: {t.resourceId.slice(0, 12)} · Trạng thái: <Badge value={t.status} />
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "8px" }}>
                      {(t.status === "PENDING" || t.status === "RELEASED" || t.status === "EXPIRED") && (
                        <button
                          type="button"
                          disabled={!hasOperationsMutate || workingId === t.id}
                          onClick={() => void updateTask(t.id, "claim")}
                          className="washi-btn washi-btn-primary washi-btn-sm"
                        >
                          Nhận nhiệm vụ
                        </button>
                      )}
                      {t.status === "IN_PROGRESS" && t.assignedTo === u?.id && (
                        <button
                          type="button"
                          disabled={workingId === t.id}
                          onClick={() => void updateTask(t.id, "release")}
                          className="washi-btn washi-btn-outline washi-btn-sm"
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

          <section className="panel" style={{ padding: "20px", background: "var(--washi-card)", border: "1px solid var(--washi-border)", borderRadius: "10px" }}>
            <h3 style={{ margin: "0 0 12px 0", fontSize: "1rem", color: "var(--washi-ink)" }}>
              Nhật ký hoạt động Kho gần nhất ({auditEvents.length})
            </h3>
            <TableScroll className="table-wrap">
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--washi-border)", background: "var(--washi-warm)" }}>
                    <th style={{ padding: "8px 10px", fontSize: "0.78rem" }}>Thời gian</th>
                    <th style={{ padding: "8px 10px", fontSize: "0.78rem" }}>Nhân sự</th>
                    <th style={{ padding: "8px 10px", fontSize: "0.78rem" }}>Sự kiện</th>
                    <th style={{ padding: "8px 10px", fontSize: "0.78rem" }}>Nội dung</th>
                  </tr>
                </thead>
                <tbody>
                  {auditEvents.map((a) => (
                    <tr key={a.id} style={{ borderBottom: "1px solid var(--washi-warm)" }}>
                      <td style={{ padding: "8px 10px", fontSize: "0.78rem", whiteSpace: "nowrap" }}>
                        {new Date(a.createdAt).toLocaleString("vi-VN")}
                      </td>
                      <td style={{ padding: "8px 10px", fontSize: "0.8rem" }}>{a.actorName}</td>
                      <td style={{ padding: "8px 10px", whiteSpace: "nowrap" }}>
                        <span className="wms-pill wms-pill-neutral">{AUDIT_EVENT_LABELS[a.eventType] || a.eventType}</span>
                      </td>
                      <td style={{ padding: "8px 10px", fontSize: "0.82rem" }}>{a.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScroll>
          </section>
        </div>
      )}

      {/* INBOUND RECEIVING MODAL */}
      {receiptTarget && (
        <Modal title="Tiếp nhận nhập kho & Nghiệm thu hiện vật Premium" onClose={() => setReceiptTarget(null)}>
          <form onSubmit={handleCreateReceipt} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {modalError && <p role="alert" style={{ color: "var(--washi-vermilion)", margin: 0 }}>{modalError}</p>}
            <div className="wms-form-grid">
              <label className="wms-field">
                <span>Phân hạng tình trạng thực tế</span>
                <select value={conditionGrade} onChange={(e) => setConditionGrade(e.target.value)}>
                  <option value="MINT">MINT — Như mới / Nguyên seal</option>
                  <option value="GRADE_A">GRADE_A — Rất tốt</option>
                  <option value="GRADE_B">GRADE_B — Khá tốt</option>
                  <option value="GRADE_C">GRADE_C — Có trầy xước nhẹ</option>
                  <option value="DAMAGED">DAMAGED — Có hư hại</option>
                </select>
              </label>
              <label className="wms-field">
                <span>Số lượng thực nhận</span>
                <input type="number" min={1} max={1000} value={receivedQuantity} onChange={(e) => setReceivedQuantity(Number(e.target.value))} required />
              </label>
              <label className="wms-field">
                <span>Số Serial / Model thực tế</span>
                <input type="text" value={serialNumber} onChange={(e) => setSerialNumber(e.target.value)} placeholder="Kiểm khớp serial thực tế" />
              </label>
              <label className="wms-field">
                <span>Tình trạng bao bì</span>
                <input type="text" value={packagingCondition} onChange={(e) => setPackagingCondition(e.target.value)} />
              </label>
            </div>
            <label className="wms-field">
              <span>Nhận xét tình trạng hiện vật (bắt buộc)</span>
              <textarea rows={2} value={conditionNotes} onChange={(e) => setConditionNotes(e.target.value)} required placeholder="Mô tả tình trạng tổng quan khi mở kiện..." />
            </label>
            <label className="wms-field">
              <span>Phụ kiện đi kèm</span>
              <input type="text" value={accessoriesNotes} onChange={(e) => setAccessoriesNotes(e.target.value)} placeholder="Hộp, sạc, giấy tờ, thẻ bảo hành..." />
            </label>
            <label className="wms-field">
              <span>Ảnh bằng chứng khi tiếp nhận (URL /images/... hoặc tùy chọn)</span>
              <input type="text" value={intakeEvidenceUrl} onChange={(e) => setIntakeEvidenceUrl(e.target.value)} placeholder="/images/catalog/... (tùy chọn)" />
            </label>
            {!hasDiscrepancy && matchingIntakeLocations.length > 0 && (
              <label className="wms-field">
                <span>Xếp ngay vào ô lưu trữ phù hợp danh mục (tùy chọn)</span>
                <select value={intakeTargetLocationId} onChange={(e) => setIntakeTargetLocationId(e.target.value)}>
                  <option value="">-- Để trạng thái Đã tiếp nhận (xếp ô sau) --</option>
                  {matchingIntakeLocations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.locationCode} — {loc.zoneName} (Còn {loc.remainingCapacity}/{loc.capacity})
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.85rem" }}>
              <input type="checkbox" checked={hasDiscrepancy} onChange={(e) => setHasDiscrepancy(e.target.checked)} />
              <span>Phát hiện sai khác / hư hỏng nghiêm trọng (Tạm giữ ON_HOLD &amp; chặn đấu giá)</span>
            </label>
            {hasDiscrepancy && (
              <label className="wms-field">
                <span>Chi tiết sai khác (bắt buộc)</span>
                <textarea rows={2} value={discrepancyNotes} onChange={(e) => setDiscrepancyNotes(e.target.value)} required />
              </label>
            )}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button type="button" className="washi-btn washi-btn-outline washi-btn-sm" onClick={() => setReceiptTarget(null)}>
                Hủy
              </button>
              <button type="submit" disabled={Boolean(workingId)} className="washi-btn washi-btn-primary washi-btn-sm">
                {workingId ? "Đang lưu..." : "Xác nhận tiếp nhận nhập kho"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* RECONCILIATION RESOLVE MODAL */}
      {resolveTarget && (
        <Modal title={`Xử lý sai lệch kiểm kê · ${resolveTarget.productName}`} onClose={() => setResolveTarget(null)}>
          <form onSubmit={handleResolveReconciliation} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {modalError && <p role="alert" style={{ color: "var(--washi-vermilion)", margin: 0 }}>{modalError}</p>}
            <label className="wms-field">
              <span>Hướng xử lý</span>
              <select value={resolveStatus} onChange={(e) => setResolveStatus(e.target.value as ReconciliationStatus)}>
                <option value="RESOLVED">Đã giải quyết (RESOLVED)</option>
                <option value="REINSPECTION_REQUESTED">Yêu cầu tái kiểm định (REINSPECTION_REQUESTED)</option>
                <option value="INVESTIGATION_FLAGGED">Chuyển điều tra &amp; Cách ly (INVESTIGATION_FLAGGED)</option>
              </select>
            </label>
            <label className="wms-field">
              <span>Ghi chú kết luận xử lý (tối thiểu 5 ký tự)</span>
              <textarea rows={3} value={resolveNotes} onChange={(e) => setResolveNotes(e.target.value)} required />
            </label>
            {resolveStatus === "RESOLVED" && (
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.84rem" }}>
                <input type="checkbox" checked={resolveClearFlag} onChange={(e) => setResolveClearFlag(e.target.checked)} />
                <span>Khôi phục trạng thái kiểm định Đạt (INSPECTED) cho hiện vật</span>
              </label>
            )}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button type="button" className="washi-btn washi-btn-outline washi-btn-sm" onClick={() => setResolveTarget(null)}>
                Hủy
              </button>
              <button type="submit" disabled={Boolean(workingId)} className="washi-btn washi-btn-primary washi-btn-sm">
                Lưu kết quả xử lý
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ITEM DETAIL DRAWER / MODAL */}
      {activeItemDetailId && (
        <WarehouseItemDetailModal
          itemId={activeItemDetailId}
          canMutate={hasOperationsMutate}
          onClose={() => setActiveItemDetailId(null)}
          onUpdated={() => void loadData()}
          notify={notify}
        />
      )}
    </main>
  );
}
