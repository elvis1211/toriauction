import type { Product } from "../../../lab/domain";
import { ApiError } from "../../../services/apiError";
import type {
  ConsignmentRequestPayload,
  ConsignmentResponseDTO,
} from "../../../services/api/sprintCApi";

const STORAGE_KEY = "torii.mock.consignments.v1";

function buildDefaultSeed(sellerId: string): ConsignmentResponseDTO[] {
  const createdAt = "2026-11-18T08:30:00.000Z";
  const updatedAt = "2026-11-19T10:15:00.000Z";
  return [
    {
      id: "cr-mock-premium-1",
      productId: "p6",
      sellerId,
      serviceType: "PREMIUM",
      status: "PROPOSAL_PENDING",
      targetPrice: 18500000,
      notes: "Đề nghị thẩm định vật lý tại kho lưu ký bảo an Torii.",
      physicalCustody: false,
      warehouseReceiptStatus: null,
      schedulingEligible: false,
      feePolicyStatus: "PENDING_POLICY",
      latestProposal: {
        id: "prop-mock-p6-v1",
        consignmentRequestId: "cr-mock-premium-1",
        versionNumber: 1,
        status: "SUBMITTED",
        marketValuation: 22000000,
        startingPrice: 15000000,
        reservePrice: 17500000,
        buyNowPrice: 25000000,
        serviceFee: 0,
        requiredDeposit: 1500000,
        appraiserId: "staff",
        appraiserNotes:
          "Hiện vật thuộc nhóm sưu tầm cao cấp, đề xuất kiểm định vật lý tại kho Torii trước khi mở phiên.",
        createdAt: updatedAt,
      },
      createdAt,
      updatedAt,
    },
    {
      id: "cr-mock-online-1",
      productId: "p5",
      sellerId,
      serviceType: "ONLINE",
      status: "PROPOSAL_ACCEPTED",
      targetPrice: 6200000,
      notes: "Ký gửi trực tuyến, người bán tự bảo quản cho tới khi chốt phiên.",
      physicalCustody: false,
      warehouseReceiptStatus: null,
      schedulingEligible: true,
      feePolicyStatus: "APPROVED",
      latestProposal: {
        id: "prop-mock-p5-v1",
        consignmentRequestId: "cr-mock-online-1",
        versionNumber: 1,
        status: "ACCEPTED",
        marketValuation: 6800000,
        startingPrice: 4500000,
        reservePrice: 5500000,
        buyNowPrice: 7500000,
        serviceFee: 350000,
        requiredDeposit: 450000,
        appraiserId: "staff",
        appraiserNotes: "Hồ sơ ảnh rõ nét, đủ điều kiện đấu giá trực tuyến.",
        createdAt,
        respondedAt: updatedAt,
      },
      createdAt,
      updatedAt,
    },
  ];
}

function readAll(): ConsignmentResponseDTO[] | null {
  try {
    const raw =
      typeof localStorage !== "undefined"
        ? localStorage.getItem(STORAGE_KEY)
        : null;
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ConsignmentResponseDTO[]) : null;
  } catch {
    return null;
  }
}

function writeAll(items: ConsignmentResponseDTO[]): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    }
  } catch {
    // Ignore storage quota errors in restricted test sandboxes
  }
}

export function resetMockConsignments(): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // noop
  }
}

export function getMockConsignments(sellerId: string): ConsignmentResponseDTO[] {
  const existing = readAll();
  if (!existing) {
    const seeded = sellerId === "seller" ? buildDefaultSeed("seller") : [];
    if (seeded.length > 0) writeAll(seeded);
    return seeded;
  }
  return existing.filter((c) => c.sellerId === sellerId);
}

export function createMockConsignment(
  sellerId: string,
  product: Product,
  payload: ConsignmentRequestPayload,
): ConsignmentResponseDTO {
  if (product.seller !== sellerId) {
    throw new ApiError(403, "Bạn không phải chủ sở hữu của sản phẩm này.");
  }
  if (product.kind !== "CONSIGNMENT") {
    throw new ApiError(
      400,
      "Chỉ sản phẩm thuộc Kho ký gửi (CONSIGNMENT) mới có thể đăng ký dịch vụ đấu giá.",
    );
  }
  if (product.moderation !== "APPROVED") {
    throw new ApiError(
      400,
      "Chỉ sản phẩm ký gửi đã được phê duyệt hồ sơ mới có thể đăng ký dịch vụ đấu giá.",
    );
  }
  if (
    payload.expectedPrice === undefined ||
    !Number.isFinite(payload.expectedPrice) ||
    payload.expectedPrice < 100000
  ) {
    throw new ApiError(
      400,
      "Giá kỳ vọng của Người bán phải hợp lệ và tối thiểu 100.000 ₫.",
    );
  }
  const all = readAll() ?? (sellerId === "seller" ? buildDefaultSeed("seller") : []);
  if (all.some((c) => c.productId === product.id)) {
    throw new ApiError(
      409,
      "Sản phẩm này đã có một yêu cầu ký gửi đấu giá đang được xử lý trong hệ thống.",
    );
  }

  const nowIso = new Date().toISOString();
  const created: ConsignmentResponseDTO = {
    id: `cr-mock-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    productId: product.id,
    sellerId,
    serviceType: payload.serviceType,
    status: "SUBMITTED",
    targetPrice: payload.expectedPrice,
    notes: payload.note?.trim() || undefined,
    physicalCustody: false,
    warehouseReceiptStatus: null,
    schedulingEligible: false,
    feePolicyStatus: "PENDING_POLICY",
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  writeAll([created, ...all]);
  return created;
}

export function acceptMockProposal(
  sellerId: string,
  requestId: string,
  proposalId: string,
): ConsignmentResponseDTO {
  const all = readAll() ?? (sellerId === "seller" ? buildDefaultSeed("seller") : []);
  const idx = all.findIndex((c) => c.id === requestId);
  if (idx < 0) {
    throw new ApiError(404, "Không tìm thấy hồ sơ ký gửi.");
  }
  const current = all[idx];
  if (current.sellerId !== sellerId) {
    throw new ApiError(403, "Bạn không có quyền thao tác trên hồ sơ ký gửi này.");
  }
  if (!current.latestProposal || current.latestProposal.id !== proposalId) {
    throw new ApiError(404, "Không tìm thấy phiên bản đề xuất định giá.");
  }
  if (current.latestProposal.status !== "SUBMITTED") {
    throw new ApiError(
      409,
      "Đề xuất định giá này đã được phản hồi hoặc không còn hiệu lực.",
    );
  }
  const nowIso = new Date().toISOString();
  const updated: ConsignmentResponseDTO = {
    ...current,
    status: "PROPOSAL_ACCEPTED",
    updatedAt: nowIso,
    latestProposal: {
      ...current.latestProposal,
      status: "ACCEPTED",
      respondedAt: nowIso,
    },
  };
  const next = [...all];
  next[idx] = updated;
  writeAll(next);
  return updated;
}

export function rejectMockProposal(
  sellerId: string,
  requestId: string,
  proposalId: string,
  feedback: string,
): ConsignmentResponseDTO {
  const trimmed = feedback.trim();
  if (trimmed.length < 10) {
    throw new ApiError(
      400,
      "Vui lòng nhập phản hồi mong muốn điều chỉnh giá tối thiểu 10 ký tự.",
    );
  }
  const all = readAll() ?? (sellerId === "seller" ? buildDefaultSeed("seller") : []);
  const idx = all.findIndex((c) => c.id === requestId);
  if (idx < 0) {
    throw new ApiError(404, "Không tìm thấy hồ sơ ký gửi.");
  }
  const current = all[idx];
  if (current.sellerId !== sellerId) {
    throw new ApiError(403, "Bạn không có quyền thao tác trên hồ sơ ký gửi này.");
  }
  if (!current.latestProposal || current.latestProposal.id !== proposalId) {
    throw new ApiError(404, "Không tìm thấy phiên bản đề xuất định giá.");
  }
  if (current.latestProposal.status !== "SUBMITTED") {
    throw new ApiError(
      409,
      "Đề xuất định giá này đã được phản hồi hoặc không còn hiệu lực.",
    );
  }
  const nowIso = new Date().toISOString();
  const updated: ConsignmentResponseDTO = {
    ...current,
    status: "SUBMITTED",
    updatedAt: nowIso,
    latestProposal: {
      ...current.latestProposal,
      status: "REJECTED",
      sellerFeedback: trimmed,
      respondedAt: nowIso,
    },
  };
  const next = [...all];
  next[idx] = updated;
  writeAll(next);
  return updated;
}

export function submitMockInboundShipment(
  sellerId: string,
  requestId: string,
  trackingNumber: string,
  carrier: string,
  notes?: string,
): ConsignmentResponseDTO {
  if (!carrier.trim() || !trackingNumber.trim()) {
    throw new ApiError(
      400,
      "Vui lòng nhập đơn vị vận chuyển và mã vận đơn gửi kho.",
    );
  }
  const all = readAll() ?? (sellerId === "seller" ? buildDefaultSeed("seller") : []);
  const idx = all.findIndex((c) => c.id === requestId);
  if (idx < 0) {
    throw new ApiError(404, "Không tìm thấy hồ sơ ký gửi.");
  }
  const current = all[idx];
  if (current.sellerId !== sellerId) {
    throw new ApiError(403, "Bạn không có quyền thao tác trên hồ sơ ký gửi này.");
  }
  if (current.serviceType !== "PREMIUM") {
    throw new ApiError(
      400,
      "Chỉ hồ sơ ký gửi Lưu kho Cao cấp (PREMIUM) mới yêu cầu gửi hiện vật về kho.",
    );
  }
  if (current.physicalCustody) {
    throw new ApiError(409, "Hiện vật đã được xác nhận lưu kho bảo an.");
  }
  const nowIso = new Date().toISOString();
  const updated: ConsignmentResponseDTO = {
    ...current,
    inboundCarrier: carrier.trim(),
    inboundTrackingNumber: trackingNumber.trim(),
    notes: notes?.trim() ? notes.trim() : current.notes,
    updatedAt: nowIso,
  };
  const next = [...all];
  next[idx] = updated;
  writeAll(next);
  return updated;
}
