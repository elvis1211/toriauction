import { request } from "./httpClient";
import { ApiError } from "../apiError";

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp?: string;
}

function unwrap<T>(res: ApiResponse<T> | T): T {
  if (res && typeof res === "object" && "data" in res) {
    return (res as ApiResponse<T>).data;
  }
  return res as T;
}

export type WarehouseStatus = "ACTIVE" | "INACTIVE" | "MAINTENANCE";
export type StorageType =
  | "PROTECTED_COMPARTMENT"
  | "STANDARD_SHELF"
  | "LARGE_BAY"
  | "OVERSIZED_BAY"
  | "SECURE_VAULT"
  | "INSPECTION_AREA"
  | "INBOUND_STAGING"
  | "QUARANTINE_AREA"
  | "OUTBOUND_STAGING";
export type StorageLocationStatus = "AVAILABLE" | "RESERVED" | "OCCUPIED" | "UNAVAILABLE";
export type PhysicalCustodyStatus =
  | "AWAITING_INBOUND"
  | "RECEIVED"
  | "STORED"
  | "IN_MOVEMENT"
  | "OUTBOUND_PREP"
  | "RELEASED"
  | "RETURNED"
  | "RETURNED_TO_SELLER";
export type InspectionStatus =
  | "PENDING_INSPECTION"
  | "INSPECTED"
  | "REINSPECTION_REQUIRED"
  | "DISCREPANCY_DETECTED"
  | "QUARANTINED";
export type InspectionType = "INTAKE" | "PERIODIC" | "REINSPECTION" | "PRE_OUTBOUND" | "RETURN_CHECK";
export type InspectionOutcome = "PASSED" | "REINSPECTION_REQUIRED" | "DISCREPANCY_DETECTED" | "QUARANTINED";
export type EvidenceType =
  | "INBOUND_PACKAGING"
  | "FRONT_VIEW"
  | "REAR_VIEW"
  | "SIDE_VIEW"
  | "SERIAL_MODEL"
  | "ACCESSORIES"
  | "VISIBLE_DAMAGE"
  | "INSPECTION_DETAIL"
  | "OUTBOUND_PACKAGING"
  | "RETURN_CONDITION";
export type ReconciliationDiscrepancyType =
  | "NONE"
  | "QUANTITY_MISMATCH"
  | "WRONG_LOCATION"
  | "CONDITION_CHANGE"
  | "MISSING_ACCESSORIES"
  | "INVESTIGATION_REQUIRED";
export type ReconciliationStatus =
  | "VERIFIED"
  | "DISCREPANCY_OPEN"
  | "REINSPECTION_REQUESTED"
  | "INVESTIGATION_FLAGGED"
  | "RESOLVED";
export type OutboundType = "ORDER_FULFILLMENT" | "RETURN_TO_SELLER";
export type OutboundStatus = "PICKING" | "PACKED" | "HANDED_OVER" | "RELEASED" | "CANCELLED";

export interface WarehouseSummaryDTO {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  syntheticRegionLabel?: string | null;
  status: WarehouseStatus;
  zoneCount: number;
  locationCount: number;
  totalCapacity: number;
  occupiedCapacity: number;
  activeItemCount: number;
  createdAt: string;
  updatedAt: string;
  unavailableLocationCount?: number;
}

export interface InventoryItemSummaryDTO {
  id: string;
  consignmentRequestId: string;
  productId: string;
  productName: string;
  productImageUrl?: string | null;
  sellerId: string;
  sellerName: string;
  categoryId: string;
  categoryName: string;
  warehouseId?: string | null;
  warehouseCode?: string | null;
  zoneId?: string | null;
  zoneCode?: string | null;
  locationId?: string | null;
  locationCode?: string | null;
  expectedQuantity: number;
  receivedQuantity: number;
  physicalQuantity: number;
  custodyStatus: PhysicalCustodyStatus;
  inspectionStatus: InspectionStatus;
  conditionGrade?: string | null;
  serialNumber?: string | null;
  consignmentStatus?: string | null;
  auctionId?: string | null;
  auctionStatus?: string | null;
  orderId?: string | null;
  orderStatus?: string | null;
  paymentStatus?: string | null;
  shippingStatus?: string | null;
  inboundTrackingNumber?: string | null;
  inboundCarrier?: string | null;
  auctionSchedulingReady: boolean;
  readinessBlockers: string[];
  evidenceCount: number;
  receivedAt?: string | null;
  storedAt?: string | null;
  lastVerifiedAt?: string | null;
  releasedAt?: string | null;
  updatedAt: string;
}

export interface StorageLocationDTO {
  id: string;
  warehouseId: string;
  zoneId: string;
  zoneCode: string;
  zoneName: string;
  locationCode: string;
  rackCode: string;
  shelfCode: string;
  cellCode: string;
  locationType: StorageType;
  capacity: number;
  currentOccupancy: number;
  remainingCapacity: number;
  status: StorageLocationStatus;
  lastVerifiedAt?: string | null;
  notes?: string | null;
  items: InventoryItemSummaryDTO[];
}

export interface WarehouseZoneDTO {
  id: string;
  warehouseId: string;
  code: string;
  name: string;
  storageType: StorageType;
  maxCapacity: number;
  active: boolean;
  description?: string | null;
  allowedCategoryIds: string[];
  allowedCategoryNames: string[];
  totalCapacity: number;
  occupiedCapacity: number;
  availableCellCount: number;
  locations: StorageLocationDTO[];
}

export interface WarehouseKpiDTO {
  awaitingInbound: number;
  receivedPendingPutaway: number;
  storedCount: number;
  inMovementCount: number;
  outboundPrepCount: number;
  releasedCount: number;
  returnedCount: number;
  attentionRequiredCount: number;
  quarantinedCount: number;
  totalCapacity: number;
  occupiedCapacity: number;
  utilizationPercent: number;
}

export interface WarehouseMatrixDTO {
  warehouse: WarehouseSummaryDTO;
  kpis: WarehouseKpiDTO;
  zones: WarehouseZoneDTO[];
}

export interface InspectionDTO {
  id: string;
  inventoryItemId: string;
  inspectionType: InspectionType;
  inspectorId: string;
  inspectorName: string;
  conditionGrade: string;
  packagingCondition?: string | null;
  accessoriesVerified: boolean;
  observations?: string | null;
  discrepancySummary?: string | null;
  outcome: InspectionOutcome;
  inspectedAt: string;
}

export interface EvidenceDTO {
  id: string;
  inventoryItemId: string;
  inspectionId?: string | null;
  evidenceType: EvidenceType;
  fileUrl: string;
  mimeType?: string | null;
  fileSizeBytes?: number | null;
  caption?: string | null;
  sellerVisible: boolean;
  uploadedBy: string;
  uploadedAt: string;
}

export interface MovementDTO {
  id: string;
  inventoryItemId: string;
  fromLocationId?: string | null;
  fromLocationCode?: string | null;
  toLocationId?: string | null;
  toLocationCode?: string | null;
  movementType: string;
  quantity: number;
  reason: string;
  status: string;
  performedBy: string;
  performedByName: string;
  notes?: string | null;
  createdAt: string;
}

export interface ReconciliationDTO {
  id: string;
  inventoryItemId: string;
  productName: string;
  locationId?: string | null;
  locationCode?: string | null;
  expectedQuantity: number;
  countedQuantity: number;
  locationMatched: boolean;
  conditionChanged: boolean;
  discrepancyType: ReconciliationDiscrepancyType;
  status: ReconciliationStatus;
  notes?: string | null;
  resolutionNotes?: string | null;
  verifiedBy: string;
  verifiedByName: string;
  resolvedBy?: string | null;
  verifiedAt: string;
  resolvedAt?: string | null;
  currentPhysicalQuantity?: number | null;
  currentLocationCode?: string | null;
  currentCustodyStatus?: PhysicalCustodyStatus | null;
  currentInspectionStatus?: InspectionStatus | null;
}

export interface OutboundRecordDTO {
  id: string;
  inventoryItemId: string;
  productName: string;
  outboundType: OutboundType;
  orderId?: string | null;
  orderStatus?: string | null;
  paymentStatus?: string | null;
  shipmentId?: string | null;
  trackingCode?: string | null;
  status: OutboundStatus;
  pickedBy?: string | null;
  packedBy?: string | null;
  releasedBy?: string | null;
  conditionRecheckPassed: boolean;
  packingEvidenceUrl?: string | null;
  handoverReference?: string | null;
  notes?: string | null;
  pickedAt?: string | null;
  packedAt?: string | null;
  releasedAt?: string | null;
  createdAt: string;
}

export interface AuditEventDTO {
  id: string;
  warehouseId?: string | null;
  inventoryItemId?: string | null;
  actorId: string;
  actorName: string;
  actorRole: string;
  eventType: string;
  summary: string;
  details?: string | null;
  createdAt: string;
}

export interface InventoryItemDetailDTO {
  item: InventoryItemSummaryDTO;
  productDescription?: string | null;
  productBrand?: string | null;
  productPrice?: number | null;
  conditionNotes?: string | null;
  accessoriesNotes?: string | null;
  receiptId?: string | null;
  responsibleStaffId?: string | null;
  responsibleStaffName?: string | null;
  inspections: InspectionDTO[];
  evidence: EvidenceDTO[];
  movements: MovementDTO[];
  reconciliations: ReconciliationDTO[];
  outboundRecords: OutboundRecordDTO[];
  auditEvents: AuditEventDTO[];
}

export interface EligibleInboundItemDTO {
  consignmentRequestId: string;
  productId: string;
  productName: string;
  productImageUrl?: string | null;
  categoryId?: string | null;
  categoryName?: string | null;
  sellerId: string;
  sellerName: string;
  consignmentStatus: string;
  feePolicyStatus: string;
  inboundTrackingNumber?: string | null;
  inboundCarrier?: string | null;
  hasReceipt: boolean;
  receiptStatus?: string | null;
  existingInventoryItemId?: string | null;
  updatedAt: string;
}

export interface EligibleOutboundItemDTO {
  inventoryItemId: string;
  consignmentRequestId: string;
  productId: string;
  productName: string;
  productImageUrl?: string | null;
  locationCode?: string | null;
  custodyStatus: PhysicalCustodyStatus;
  inspectionStatus: InspectionStatus;
  suggestedOutboundType: OutboundType;
  orderId?: string | null;
  orderStatus?: string | null;
  paymentStatus?: string | null;
  shippingStatus?: string | null;
  trackingCode?: string | null;
  eligibleForOutbound: boolean;
  blockers: string[];
  activeOutboundRecord?: OutboundRecordDTO | null;
}

export interface AuctionReadinessDTO {
  consignmentRequestId: string;
  inventoryItemId?: string | null;
  productId: string;
  productName: string;
  categoryName?: string | null;
  custodyStatus: PhysicalCustodyStatus;
  inspectionStatus: InspectionStatus;
  locationCode?: string | null;
  physicalCustodyConfirmed: boolean;
  readyForAuction: boolean;
  blockers: string[];
  receivedAt?: string | null;
  storedAt?: string | null;
  productImageUrl?: string | null;
  consignmentStatus?: string | null;
  auctionId?: string | null;
  auctionStatus?: string | null;
}

export interface SellerCustodyViewDTO {
  consignmentRequestId: string;
  productId: string;
  productName: string;
  serviceType: string;
  custodyStatus: PhysicalCustodyStatus;
  inspectionStatus: InspectionStatus;
  conditionGrade?: string | null;
  conditionSummary?: string | null;
  accessoriesSummary?: string | null;
  physicalCustodyConfirmed: boolean;
  discrepancyOpen: boolean;
  receivedAt?: string | null;
  storedAt?: string | null;
  lastVerifiedAt?: string | null;
  releasedAt?: string | null;
  permittedEvidence: Array<{
    id: string;
    evidenceType: EvidenceType;
    fileUrl: string;
    caption?: string | null;
    uploadedAt: string;
  }>;
}

export interface PageResponseDTO<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface EvidencePayload {
  evidenceType: EvidenceType;
  fileUrl: string;
  caption?: string;
  sellerVisible?: boolean;
}

function buildQuery(params: Record<string, string | number | boolean | undefined | null>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && String(v).trim() !== "") {
      qs.set(k, String(v));
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : "";
}

async function call<T>(method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<T> {
  try {
    const res = await request<ApiResponse<T> | T>(method, path, body);
    return unwrap(res);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(0, "Không thể kết nối tới dịch vụ quản lý kho (WMS).");
  }
}

export const warehouseApi = {
  // Staff Read
  listWarehouses: () => call<WarehouseSummaryDTO[]>("GET", "/staff/warehouse/warehouses"),
  getMatrix: (params?: { warehouseId?: string; categoryId?: string; search?: string }) =>
    call<WarehouseMatrixDTO>("GET", `/staff/warehouse/matrix${buildQuery(params || {})}`),
  searchItems: (params?: {
    warehouseId?: string;
    zoneId?: string;
    categoryId?: string;
    custodyStatus?: string;
    inspectionStatus?: string;
    auctionStatus?: string;
    search?: string;
    page?: number;
    size?: number;
  }) => call<PageResponseDTO<InventoryItemSummaryDTO>>("GET", `/staff/warehouse/items${buildQuery(params || {})}`),
  getItemDetail: (itemId: string) => call<InventoryItemDetailDTO>("GET", `/staff/warehouse/items/${itemId}`),
  getSuggestedLocations: (itemId: string, warehouseId?: string) =>
    call<StorageLocationDTO[]>("GET", `/staff/warehouse/items/${itemId}/suggested-locations${buildQuery({ warehouseId })}`),
  getInboundQueue: () => call<EligibleInboundItemDTO[]>("GET", "/staff/warehouse/inbound-queue"),
  getOutboundQueue: () => call<EligibleOutboundItemDTO[]>("GET", "/staff/warehouse/outbound-queue"),
  listReconciliations: (openOnly = false) =>
    call<ReconciliationDTO[]>("GET", `/staff/warehouse/reconciliations${buildQuery({ openOnly })}`),
  listAuctionReadiness: () => call<AuctionReadinessDTO[]>("GET", "/staff/warehouse/readiness"),
  getConsignmentReadiness: (consignmentRequestId: string) =>
    call<AuctionReadinessDTO>("GET", `/staff/warehouse/consignments/${consignmentRequestId}/readiness`),
  getAuditEvents: (params?: { warehouseId?: string; page?: number; size?: number }) =>
    call<PageResponseDTO<AuditEventDTO>>("GET", `/staff/warehouse/audit-events${buildQuery(params || {})}`),

  // Staff Operations Mutations
  receiveInbound: (
    consignmentRequestId: string,
    payload: {
      conditionGrade: string;
      conditionNotes: string;
      accessoriesNotes?: string;
      packagingCondition?: string;
      receivedQuantity: number;
      serialNumber?: string;
      hasDiscrepancy: boolean;
      discrepancyNotes?: string;
      targetLocationId?: string;
      evidence?: EvidencePayload[];
    }
  ) => call<InventoryItemDetailDTO>("POST", `/staff/warehouse/inbound/${consignmentRequestId}/receive`, payload),

  recordInspection: (
    itemId: string,
    payload: {
      inspectionType: InspectionType;
      conditionGrade: string;
      packagingCondition?: string;
      accessoriesVerified: boolean;
      observations: string;
      discrepancySummary?: string;
      outcome: InspectionOutcome;
      evidence?: EvidencePayload[];
    }
  ) => call<InventoryItemDetailDTO>("POST", `/staff/warehouse/items/${itemId}/inspections`, payload),

  addEvidence: (itemId: string, payload: EvidencePayload) =>
    call<EvidenceDTO>("POST", `/staff/warehouse/items/${itemId}/evidence`, payload),

  updateEvidenceVisibility: (itemId: string, evidenceId: string, sellerVisible: boolean) =>
    call<EvidenceDTO>("PATCH", `/staff/warehouse/items/${itemId}/evidence/${evidenceId}/visibility`, { sellerVisible }),

  allocateLocation: (itemId: string, payload: { locationId: string; notes?: string }) =>
    call<InventoryItemDetailDTO>("POST", `/staff/warehouse/items/${itemId}/allocate`, payload),

  moveItem: (
    itemId: string,
    payload: { toLocationId: string; reason: string; movementType?: string; notes?: string }
  ) => call<InventoryItemDetailDTO>("POST", `/staff/warehouse/items/${itemId}/move`, payload),

  createReconciliation: (
    itemId: string,
    payload: {
      countedQuantity: number;
      locationMatched: boolean;
      conditionChanged: boolean;
      discrepancyType: ReconciliationDiscrepancyType;
      notes?: string;
    }
  ) => call<ReconciliationDTO>("POST", `/staff/warehouse/items/${itemId}/reconciliations`, payload),

  resolveReconciliation: (
    reconciliationId: string,
    payload: { status: ReconciliationStatus; resolutionNotes: string; clearItemDiscrepancy?: boolean }
  ) => call<ReconciliationDTO>("POST", `/staff/warehouse/reconciliations/${reconciliationId}/resolve`, payload),

  prepareOutbound: (
    itemId: string,
    payload: {
      outboundType: OutboundType;
      orderId?: string;
      conditionRecheckPassed: boolean;
      packingEvidenceUrl?: string;
      notes?: string;
    }
  ) => call<OutboundRecordDTO>("POST", `/staff/warehouse/items/${itemId}/outbound/prepare`, payload),

  markOutboundPacked: (outboundRecordId: string, payload?: { packingEvidenceUrl?: string; notes?: string }) =>
    call<OutboundRecordDTO>("POST", `/staff/warehouse/outbound/${outboundRecordId}/pack`, payload || {}),

  completeOutboundHandover: (outboundRecordId: string, payload?: { handoverReference?: string; notes?: string }) =>
    call<OutboundRecordDTO>("POST", `/staff/warehouse/outbound/${outboundRecordId}/handover`, payload || {}),

  // Seller Privacy-Filtered Custody View
  getSellerCustody: (consignmentRequestId: string) =>
    call<SellerCustodyViewDTO>("GET", `/seller/consignment-requests/${consignmentRequestId}/warehouse-custody`),

  // Admin Warehouse Configuration
  adminListWarehouses: () => call<WarehouseSummaryDTO[]>("GET", "/admin/warehouses"),
  adminCreateWarehouse: (payload: {
    code: string;
    name: string;
    description?: string;
    syntheticRegionLabel?: string;
  }) => call<WarehouseSummaryDTO>("POST", "/admin/warehouses", payload),
  adminUpdateWarehouse: (
    warehouseId: string,
    payload: { name?: string; description?: string; syntheticRegionLabel?: string; status?: WarehouseStatus }
  ) => call<WarehouseSummaryDTO>("PUT", `/admin/warehouses/${warehouseId}`, payload),
  adminCreateZone: (
    warehouseId: string,
    payload: {
      code: string;
      name: string;
      storageType: StorageType;
      maxCapacity: number;
      description?: string;
      allowedCategoryIds: string[];
    }
  ) => call<WarehouseZoneDTO>("POST", `/admin/warehouses/${warehouseId}/zones`, payload),
  adminUpdateZone: (
    zoneId: string,
    payload: {
      name?: string;
      storageType?: StorageType;
      maxCapacity?: number;
      active?: boolean;
      description?: string;
      allowedCategoryIds?: string[];
    }
  ) => call<WarehouseZoneDTO>("PUT", `/admin/warehouses/zones/${zoneId}`, payload),
  adminCreateLocation: (
    zoneId: string,
    payload: {
      rackCode: string;
      shelfCode: string;
      cellCode: string;
      locationType?: StorageType;
      capacity: number;
      notes?: string;
    }
  ) => call<StorageLocationDTO>("POST", `/admin/warehouses/zones/${zoneId}/locations`, payload),
  adminCreateLocationsBatch: (
    zoneId: string,
    payload: {
      rackCode: string;
      shelfCount: number;
      cellsPerShelf: number;
      locationType?: StorageType;
      capacityPerCell: number;
    }
  ) => call<StorageLocationDTO[]>("POST", `/admin/warehouses/zones/${zoneId}/locations/batch`, payload),
  adminUpdateLocationStatus: (
    locationId: string,
    payload: { status: StorageLocationStatus; notes?: string; capacity?: number }
  ) => call<StorageLocationDTO>("PATCH", `/admin/warehouses/locations/${locationId}/status`, payload),
  adminGetAuditEvents: (params?: { warehouseId?: string; page?: number; size?: number }) =>
    call<PageResponseDTO<AuditEventDTO>>("GET", `/admin/warehouses/audit-events${buildQuery(params || {})}`),
};

export const CUSTODY_LABELS: Record<PhysicalCustodyStatus, string> = {
  AWAITING_INBOUND: "Chờ nhập kho",
  RECEIVED: "Đã tiếp nhận (chờ xếp ô)",
  STORED: "Đang lưu kho",
  IN_MOVEMENT: "Đang điều chuyển",
  OUTBOUND_PREP: "Chuẩn bị xuất kho",
  RELEASED: "Đã xuất kho",
  RETURNED: "Hàng hoàn chờ tái kiểm định",
  RETURNED_TO_SELLER: "Đã xuất trả người bán",
};

export const CONDITION_GRADE_LABELS: Record<string, string> = {
  MINT: "Như mới (Mint)",
  GRADE_A: "Hạng A — Rất tốt",
  GRADE_B: "Hạng B — Khá tốt",
  GRADE_C: "Hạng C — Đã qua sử dụng",
  DAMAGED: "Có hư hại",
  GOOD: "Tốt",
  NEW: "Mới nguyên seal",
  LIKE_NEW: "Như mới",
};

export function formatConditionGrade(grade?: string | null): string {
  if (!grade) return "Chưa phân hạng";
  const key = grade.trim().toUpperCase();
  return CONDITION_GRADE_LABELS[key] || grade;
}

export const INSPECTION_TYPE_LABELS: Record<InspectionType, string> = {
  INTAKE: "Kiểm định tiếp nhận",
  PERIODIC: "Kiểm định định kỳ",
  REINSPECTION: "Tái kiểm định",
  PRE_OUTBOUND: "Kiểm tra trước xuất kho",
  RETURN_CHECK: "Kiểm định hàng hoàn",
};

export const INSPECTION_OUTCOME_LABELS: Record<InspectionOutcome, string> = {
  PASSED: "Đạt kiểm định",
  REINSPECTION_REQUIRED: "Yêu cầu tái kiểm định",
  DISCREPANCY_DETECTED: "Phát hiện sai lệch",
  QUARANTINED: "Cách ly hiện vật",
};

export const MOVEMENT_TYPE_LABELS: Record<string, string> = {
  INBOUND_PUTAWAY: "Xếp vị trí nhập kho",
  INTERNAL_RELOCATION: "Điều chuyển nội bộ",
  QUARANTINE_MOVE: "Chuyển khu cách ly",
  OUTBOUND_PREP: "Soạn hàng xuất kho",
  OUTBOUND_RELEASE: "Xuất kho giao người mua",
  RETURN_TO_SELLER: "Xuất trả người bán",
  BUYER_RETURN_INTAKE: "Tiếp nhận hàng hoàn",
};

export const OUTBOUND_TYPE_LABELS: Record<OutboundType, string> = {
  ORDER_FULFILLMENT: "Giao đơn trúng đấu giá",
  RETURN_TO_SELLER: "Xuất trả người bán",
};

export const OUTBOUND_STATUS_LABELS: Record<OutboundStatus, string> = {
  PICKING: "Đang lấy hàng",
  PACKED: "Đã đóng gói",
  HANDED_OVER: "Đang bàn giao",
  RELEASED: "Đã xuất kho",
  CANCELLED: "Đã hủy",
};

export const LOCATION_STATUS_LABELS: Record<StorageLocationStatus, string> = {
  AVAILABLE: "Còn trống",
  RESERVED: "Đã giữ chỗ",
  OCCUPIED: "Đã đầy",
  UNAVAILABLE: "Tạm khóa",
};

export const INSPECTION_LABELS: Record<InspectionStatus, string> = {
  PENDING_INSPECTION: "Chờ kiểm định",
  INSPECTED: "Đạt kiểm định",
  REINSPECTION_REQUIRED: "Cần tái kiểm định",
  DISCREPANCY_DETECTED: "Phát hiện sai lệch",
  QUARANTINED: "Đang cách ly",
};

export const STORAGE_TYPE_LABELS: Record<StorageType, string> = {
  PROTECTED_COMPARTMENT: "Ngăn bảo vệ chống ẩm/va đập",
  STANDARD_SHELF: "Kệ lưu trữ tiêu chuẩn",
  LARGE_BAY: "Khoang hàng lớn",
  OVERSIZED_BAY: "Khoang hàng quá khổ",
  SECURE_VAULT: "Tủ khóa an ninh cao",
  INSPECTION_AREA: "Khu kiểm định",
  INBOUND_STAGING: "Khu chờ nhập kho",
  QUARANTINE_AREA: "Khu cách ly / xử lý sai lệch",
  OUTBOUND_STAGING: "Khu chờ xuất kho",
};

export const EVIDENCE_TYPE_LABELS: Record<EvidenceType, string> = {
  INBOUND_PACKAGING: "Đóng gói khi nhận",
  FRONT_VIEW: "Mặt trước",
  REAR_VIEW: "Mặt sau",
  SIDE_VIEW: "Cạnh bên",
  SERIAL_MODEL: "Số serial / Model",
  ACCESSORIES: "Phụ kiện đi kèm",
  VISIBLE_DAMAGE: "Khuyết điểm / hư hại",
  INSPECTION_DETAIL: "Chi tiết kiểm định",
  OUTBOUND_PACKAGING: "Đóng gói xuất kho",
  RETURN_CONDITION: "Tình trạng hoàn hàng",
};

export const WAREHOUSE_STATUS_LABELS: Record<WarehouseStatus, string> = {
  ACTIVE: "Đang hoạt động",
  INACTIVE: "Ngưng hoạt động",
  MAINTENANCE: "Đang bảo trì",
};

export const RECONCILIATION_TYPE_LABELS: Record<ReconciliationDiscrepancyType, string> = {
  NONE: "Khớp tồn kho",
  QUANTITY_MISMATCH: "Sai lệch số lượng",
  WRONG_LOCATION: "Đặt nhầm vị trí ô kho",
  CONDITION_CHANGE: "Thay đổi tình trạng bảo quản",
  MISSING_ACCESSORIES: "Thiếu phụ kiện đi kèm",
  INVESTIGATION_REQUIRED: "Cần điều tra chuyên sâu",
};

export const RECONCILIATION_STATUS_LABELS: Record<ReconciliationStatus, string> = {
  VERIFIED: "Đã đối khớp",
  DISCREPANCY_OPEN: "Đang mở sai lệch",
  REINSPECTION_REQUESTED: "Chờ tái kiểm định",
  INVESTIGATION_FLAGGED: "Đang điều tra",
  RESOLVED: "Đã giải quyết",
};

export const AUDIT_EVENT_LABELS: Record<string, string> = {
  WAREHOUSE_CREATED: "Tạo kho hàng",
  WAREHOUSE_UPDATED: "Cập nhật kho",
  ZONE_CREATED: "Tạo khu vực",
  ZONE_UPDATED: "Cập nhật khu vực",
  LOCATION_CREATED: "Tạo ô lưu trữ",
  LOCATIONS_BATCH_CREATED: "Tạo lô ô lưu trữ",
  LOCATION_STATUS_UPDATED: "Đổi trạng thái ô",
  INBOUND_RECEIVED: "Tiếp nhận nhập kho",
  LOCATION_ALLOCATED: "Xếp vị trí kho",
  INTERNAL_RELOCATED: "Điều chuyển nội bộ",
  QUARANTINE_MOVED: "Chuyển khu cách ly",
  INSPECTION_RECORDED: "Ghi nhận kiểm định",
  EVIDENCE_UPLOADED: "Tải ảnh bằng chứng",
  EVIDENCE_VISIBILITY_UPDATED: "Đổi quyền xem ảnh",
  RECONCILIATION_VERIFIED: "Kiểm kê khớp",
  RECONCILIATION_DISCREPANCY: "Phát hiện sai lệch",
  RECONCILIATION_RESOLVED: "Đã xử lý sai lệch",
  OUTBOUND_PREPARED: "Chuẩn bị xuất kho",
  OUTBOUND_PACKED: "Hoàn tất đóng gói",
  OUTBOUND_RELEASED: "Bàn giao xuất kho",
  BUYER_RETURN_INTAKE: "Nhận hàng hoàn",
};
