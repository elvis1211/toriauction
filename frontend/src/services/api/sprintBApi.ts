import { request } from "./httpClient";
import { ApiError } from "../apiError";

export interface CategoryDTO {
  id: string;
  name: string;
  description?: string;
  active: boolean;
  productCount?: number;
}

export type ProductKind = "FIXED" | "CONSIGNMENT";
export type ProductModerationStatus = "PENDING" | "APPROVED" | "REJECTED";
export type ProductCondition =
  | "NEW"
  | "LIKE_NEW"
  | "VERY_GOOD"
  | "GOOD"
  | "ACCEPTABLE";

export interface ProductCreateRequest {
  name: string;
  categoryId: string;
  description: string;
  price: number;
  stock: number;
  kind: ProductKind;
  condition?: string;
  brand?: string;
  serial?: string;
  images: string[];
}

export interface ProductResponseDTO {
  id: string;
  sellerId: string;
  sellerName?: string;
  sellerShopName?: string;
  sellerScore?: number;
  categoryId: string;
  categoryName?: string;
  name: string;
  description: string;
  condition?: string;
  brand?: string;
  serial?: string;
  imageUrl?: string;
  images: string[];
  price: number;
  stock: number;
  reserved: number;
  allocated: number;
  sold: number;
  available?: number;
  kind: ProductKind;
  moderation: ProductModerationStatus;
  rejectionNote?: string;
  paused: boolean;
  custody?: string;
  custodyStatus?: string;
  taskId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductInventoryDTO {
  id: string;
  name: string;
  description?: string;
  condition?: string;
  brand?: string;
  serial?: string;
  imageUrl?: string;
  categoryId?: string;
  categoryName?: string;
  price: number;
  stock: number;
  reserved: number;
  allocated: number;
  sold: number;
  available: number;
  kind: ProductKind;
  moderation: ProductModerationStatus;
  rejectionNote?: string;
  paused: boolean;
  custody?: string;
  custodyStatus?: string;
  canAuction?: boolean;
  images: string[];
  createdAt?: string;
}

export interface StaffTaskDTO {
  id: string;
  taskType: string;
  resourceId: string;
  permissionGroup: string;
  requiredPermission?: string;
  assignedTo?: string;
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "RESOLVED" | "RELEASED" | "EXPIRED" | "REASSIGNED";
  claimedAt?: string;
  leaseExpiresAt?: string;
  leaseDurationMinutes?: number;
  priority: number;
  resolutionNote?: string;
  resolutionAction?: string;
  createdAt?: string;
}

export interface StaffGroupStatsDTO {
  group: string;
  unclaimedCount: number;
  inProgressCount: number;
  myActiveCount: number;
  completedCount: number;
  overdueOrExpiredCount: number;
  releasedOrReassignedCount: number;
  totalCount: number;
}

export interface TaskClaimResponseDTO {
  taskId: string;
  assignedTo: string;
  status: string;
  claimedAt: string;
  leaseExpiresAt: string;
  message: string;
}

export interface ProductReviewRequest {
  action: "APPROVE" | "REJECT";
  reason?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export interface ConsignmentRequestPayload {
  serviceType: "ONLINE" | "PREMIUM";
  expectedPrice?: number;
  note?: string;
}

/**
 * Sprint B & Real Backend API Adapter:
 * Strictly aligns with Spring Boot Modular Monolith REST API contracts.
 */
export const sprintBApi = {
  /**
   * Fetch 15 standard system categories.
   * Public endpoint: GET /api/v1/catalog/categories
   */
  async getCategories(): Promise<CategoryDTO[]> {
    try {
      const res = await request<CategoryDTO[] | ApiResponse<CategoryDTO[]>>(
        "GET",
        "/catalog/categories",
      );
      if (Array.isArray(res)) return res;
      if (res && typeof res === "object" && "data" in res && Array.isArray(res.data)) {
        return res.data;
      }
      return [];
    } catch (err) {
      if (err instanceof ApiError) {
        throw err;
      }
      throw new ApiError(0, "Không thể tải danh mục từ máy chủ.");
    }
  },

  /**
   * Public product catalog: GET /api/v1/products
   * Returns paginated list of APPROVED products.
   */
  async getPublicProducts(
    categoryId?: string,
    page = 0,
    size = 20,
  ): Promise<ProductResponseDTO[]> {
    try {
      const query = `?page=${page}&size=${size}${categoryId ? `&categoryId=${encodeURIComponent(categoryId)}` : ""}`;
      const res = await request<PageResponse<ProductResponseDTO> | ApiResponse<PageResponse<ProductResponseDTO>>>(
        "GET",
        `/products${query}`,
      );
      if (res && "data" in res && res.data && "content" in res.data) {
        return (res as ApiResponse<PageResponse<ProductResponseDTO>>).data.content;
      }
      if (res && "content" in res && Array.isArray((res as PageResponse<ProductResponseDTO>).content)) {
        return (res as PageResponse<ProductResponseDTO>).content;
      }
      if (Array.isArray(res)) return res;
      return [];
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(0, "Không thể tải danh sách sản phẩm công khai.");
    }
  },

  /**
   * Seller creates a product (FIXED or CONSIGNMENT).
   * Generates a shared queue moderation task.
   * Endpoint: POST /api/v1/seller/products
   */
  async createProduct(req: ProductCreateRequest): Promise<ProductResponseDTO> {
    try {
      const res = await request<ProductResponseDTO | ApiResponse<ProductResponseDTO>>(
        "POST",
        "/seller/products",
        req,
      );
      if (res && typeof res === "object" && "data" in res && (res as ApiResponse<ProductResponseDTO>).data) {
        return (res as ApiResponse<ProductResponseDTO>).data;
      }
      return res as ProductResponseDTO;
    } catch (err) {
      if (err instanceof ApiError) {
        throw err;
      }
      throw new ApiError(0, "Lỗi kết nối khi đăng sản phẩm.");
    }
  },

  /**
   * Seller queries inventory by kind (FIXED or CONSIGNMENT).
   * Endpoint: GET /api/v1/seller/products/inventory?kind=FIXED|CONSIGNMENT
   */
  async getInventory(kind?: ProductKind): Promise<ProductInventoryDTO[]> {
    try {
      const query = kind ? `?kind=${kind}` : "";
      const res = await request<ProductInventoryDTO[] | ApiResponse<ProductInventoryDTO[]>>(
        "GET",
        `/seller/products/inventory${query}`,
      );
      if (Array.isArray(res)) return res;
      if (res && typeof res === "object" && "data" in res && Array.isArray(res.data)) {
        return res.data;
      }
      return [];
    } catch (err) {
      if (err instanceof ApiError) {
        throw err;
      }
      throw new ApiError(0, "Không thể tải danh sách kho hàng.");
    }
  },

  /**
   * Seller requests auction service for approved consignment product.
   * Endpoint: POST /api/v1/seller/products/{id}/consignment-request
   */
  async createConsignmentRequest(
    productId: string,
    payload?: ConsignmentRequestPayload,
  ): Promise<string> {
    try {
      const res = await request<Record<string, unknown> | string>(
        "POST",
        `/seller/products/${productId}/consignment-request`,
        payload,
      );
      if (res && typeof res === "object" && "data" in res) {
        const data = (res as { data: unknown }).data;
        if (typeof data === "string") return data;
        if (data && typeof data === "object" && "id" in data) {
          return String((data as { id: unknown }).id);
        }
      }
      if (typeof res === "string") return res;
      if (res && typeof res === "object" && "id" in res) {
        return String((res as { id: unknown }).id);
      }
      return "SUCCESS";
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(0, "Không thể gửi yêu cầu dịch vụ đấu giá.");
    }
  },

  /**
   * Staff queries task queue by group:
   * Endpoint: GET /api/v1/staff/tasks/queue?group={group}&page={page}&size={size}
   */
  async getStaffTasks(
    group: string = "REVIEW",
    page = 0,
    size = 20,
  ): Promise<StaffTaskDTO[]> {
    try {
      const res = await request<PageResponse<StaffTaskDTO> | ApiResponse<PageResponse<StaffTaskDTO>>>(
        "GET",
        `/staff/tasks/queue?group=${group}&page=${page}&size=${size}`,
      );
      if (res && "data" in res && res.data && "content" in res.data) {
        return (res as ApiResponse<PageResponse<StaffTaskDTO>>).data.content;
      }
      if (res && "content" in res && Array.isArray((res as PageResponse<StaffTaskDTO>).content)) {
        return (res as PageResponse<StaffTaskDTO>).content;
      }
      if (Array.isArray(res)) return res;
      return [];
    } catch (err) {
      if (err instanceof ApiError) {
        throw err;
      }
      throw new ApiError(0, "Không thể tải hàng đợi nhiệm vụ Staff.");
    }
  },

  /**
   * Legacy alias: queries REVIEW tasks.
   */
  async getProductModerationTasks(): Promise<StaffTaskDTO[]> {
    return this.getStaffTasks("REVIEW");
  },

  /**
   * Staff claims a task from shared queue.
   * Endpoint: POST /api/v1/staff/tasks/{id}/claim
   */
  async claimTask(taskId: string): Promise<TaskClaimResponseDTO> {
    try {
      const res = await request<TaskClaimResponseDTO | ApiResponse<TaskClaimResponseDTO>>(
        "POST",
        `/staff/tasks/${taskId}/claim`,
      );
      if (res && typeof res === "object" && "data" in res && (res as ApiResponse<TaskClaimResponseDTO>).data) {
        return (res as ApiResponse<TaskClaimResponseDTO>).data;
      }
      return res as TaskClaimResponseDTO;
    } catch (err) {
      if (err instanceof ApiError) {
        throw err;
      }
      throw new ApiError(0, "Không thể nhận xử lý nhiệm vụ.");
    }
  },

  /**
   * Staff approves or rejects a product in review.
   * Endpoint: POST /api/v1/staff/products/tasks/{taskId}/review
   */
  async reviewProduct(
    taskId: string,
    action: "APPROVE" | "REJECT",
    reason?: string,
  ): Promise<ProductResponseDTO> {
    try {
      const res = await request<ProductResponseDTO | ApiResponse<ProductResponseDTO>>(
        "POST",
        `/staff/products/tasks/${taskId}/review`,
        { action, reason },
      );
      if (res && typeof res === "object" && "data" in res && (res as ApiResponse<ProductResponseDTO>).data) {
        return (res as ApiResponse<ProductResponseDTO>).data;
      }
      return res as ProductResponseDTO;
    } catch (err) {
      if (err instanceof ApiError) {
        throw err;
      }
      throw new ApiError(0, "Không thể gửi kết quả kiểm duyệt sản phẩm.");
    }
  },

  /**
   * Public / Staff get product details by ID.
   * Endpoint: GET /api/v1/products/{id}
   */
  async getReviewSubject(taskId: string): Promise<ProductResponseDTO> {
    const response = await request<ApiResponse<ProductResponseDTO>>("GET", "/staff/products/tasks/" + encodeURIComponent(taskId) + "/subject");
    return response.data;
  },

  async getProductDetails(id: string): Promise<ProductResponseDTO> {
    try {
      const res = await request<ProductResponseDTO | ApiResponse<ProductResponseDTO>>(
        "GET",
        `/products/${id}`,
      );
      if (res && typeof res === "object" && "data" in res && (res as ApiResponse<ProductResponseDTO>).data) {
        return (res as ApiResponse<ProductResponseDTO>).data;
      }
      return res as ProductResponseDTO;
    } catch (err) {
      if (err instanceof ApiError) {
        throw err;
      }
      throw new ApiError(0, "Không thể tải chi tiết sản phẩm.");
    }
  },

  async searchPublicProducts(params: {
    categoryId?: string;
    minPrice?: number;
    maxPrice?: number;
    search?: string;
    condition?: string;
    page?: number;
    size?: number;
  }): Promise<PageResponse<ProductResponseDTO>> {
    const qs = new URLSearchParams();
    qs.set("page", String(params.page ?? 0));
    qs.set("size", String(params.size ?? 20));
    if (params.categoryId) qs.set("categoryId", params.categoryId);
    if (params.minPrice !== undefined && !Number.isNaN(params.minPrice)) qs.set("minPrice", String(params.minPrice));
    if (params.maxPrice !== undefined && !Number.isNaN(params.maxPrice)) qs.set("maxPrice", String(params.maxPrice));
    if (params.search) qs.set("search", params.search);
    if (params.condition) qs.set("condition", params.condition);
    const res = await request<ApiResponse<PageResponse<ProductResponseDTO>>>("GET", `/products?${qs.toString()}`);
    return res.data;
  },

  async resubmitProduct(id: string, req: ProductCreateRequest): Promise<ProductResponseDTO> {
    const res = await request<ApiResponse<ProductResponseDTO>>("PUT", `/seller/products/${id}/resubmit`, req);
    return res.data;
  },

  async pauseProduct(id: string, pause: boolean): Promise<string> {
    const res = await request<ApiResponse<string>>("PATCH", `/seller/products/${id}/pause?pause=${pause}`);
    return res.message || res.data || "Đã cập nhật trạng thái bán.";
  },

  async submitRevision(
    id: string,
    req: { name: string; description: string; price: number; condition?: string; images: string[] },
  ): Promise<unknown> {
    const res = await request<ApiResponse<unknown>>("POST", `/seller/products/${id}/revision`, req);
    return res.data;
  },

  async reviewRevision(taskId: string, action: "APPROVE" | "REJECT", reason?: string): Promise<unknown> {
    const res = await request<ApiResponse<unknown>>("POST", `/staff/products/tasks/${taskId}/review-revision`, { action, reason });
    return res.data;
  },

  async getStaffGroupTasks(group: string): Promise<StaffTaskDTO[]> {
    const res = await request<ApiResponse<StaffTaskDTO[]>>("GET", `/staff/tasks/group-all?group=${encodeURIComponent(group)}`);
    return Array.isArray(res.data) ? res.data : [];
  },

  async getStaffGroupStats(group: string): Promise<StaffGroupStatsDTO> {
    const res = await request<ApiResponse<StaffGroupStatsDTO>>("GET", `/staff/tasks/stats?group=${encodeURIComponent(group)}`);
    return res.data;
  },

  async getMyActiveTasks(): Promise<StaffTaskDTO[]> {
    const res = await request<ApiResponse<StaffTaskDTO[]>>("GET", "/staff/tasks/my-active");
    return Array.isArray(res.data) ? res.data : [];
  },

  async releaseTask(taskId: string, reason?: string): Promise<string> {
    const res = await request<ApiResponse<string>>("POST", `/staff/tasks/${taskId}/release`, { reason: reason || "Trả lại hàng đợi" });
    return res.message || res.data || "Đã trả lại nhiệm vụ.";
  },

  async resolveTask(taskId: string, action: string, note: string): Promise<StaffTaskDTO> {
    const res = await request<ApiResponse<StaffTaskDTO>>("POST", `/staff/tasks/${taskId}/resolve`, { action, note });
    return res.data;
  },

  async adminGetCategories(): Promise<CategoryDTO[]> {
    const res = await request<ApiResponse<CategoryDTO[]>>("GET", "/admin/categories");
    return Array.isArray(res.data) ? res.data : [];
  },

  async adminCreateCategory(payload: { name: string; description?: string; slug?: string }): Promise<CategoryDTO> {
    const res = await request<ApiResponse<CategoryDTO>>("POST", "/admin/categories", payload);
    return res.data;
  },

  async adminToggleCategoryActive(id: string, active: boolean): Promise<CategoryDTO> {
    const res = await request<ApiResponse<CategoryDTO>>("PATCH", `/admin/categories/${id}/active?active=${active}`);
    return res.data;
  },
};
