package com.nexus.modules.warehouse.controller;

import com.nexus.common.api.ApiResponse;
import com.nexus.modules.warehouse.domain.WarehouseEnums;
import com.nexus.modules.warehouse.dto.WarehouseRequestDTOs.*;
import com.nexus.modules.warehouse.dto.WarehouseResponseDTOs.*;
import com.nexus.modules.warehouse.service.WarehouseConfigService;
import com.nexus.modules.warehouse.service.WarehouseService;
import com.nexus.security.SecurityUserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/staff/warehouse")
@PreAuthorize("hasRole('STAFF') or hasRole('ADMIN')")
@SecurityRequirement(name = "BearerAuth")
@Tag(name = "Staff Warehouse Management (WMS)", description = "Hệ thống quản lý kho lưu ký vật lý, ma trận vị trí, kiểm định, kiểm kê và xuất kho")
public class StaffWarehouseManagementController {

    private final WarehouseService warehouseService;
    private final WarehouseConfigService configService;

    public StaffWarehouseManagementController(WarehouseService warehouseService, WarehouseConfigService configService) {
        this.warehouseService = warehouseService;
        this.configService = configService;
    }

    // ==================== LEAST-PRIVILEGE READ VISIBILITY BY STAFF GROUP ====================

    @GetMapping("/warehouses")
    @PreAuthorize("@permissionGuard.hasGroup(authentication, 'OPERATIONS') or @permissionGuard.isActiveAdmin(authentication)")
    @Operation(summary = "Danh sách kho lưu ký")
    public ResponseEntity<ApiResponse<List<WarehouseSummaryDTO>>> listWarehouses() {
        return ResponseEntity.ok(ApiResponse.ok("Danh sách kho hàng", configService.listWarehouses()));
    }

    @GetMapping("/matrix")
    @PreAuthorize("@permissionGuard.hasGroup(authentication, 'OPERATIONS') or @permissionGuard.isActiveAdmin(authentication)")
    @Operation(summary = "Ma trận kho trực quan theo Kho -> Khu vực -> Kệ -> Tầng -> Ô")
    public ResponseEntity<ApiResponse<WarehouseMatrixDTO>> getMatrix(
            @RequestParam(required = false) String warehouseId,
            @RequestParam(required = false) String categoryId,
            @RequestParam(required = false) String search
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Ma trận kho hàng", warehouseService.getWarehouseMatrix(warehouseId, categoryId, search)));
    }

    @GetMapping("/items")
    @PreAuthorize("@permissionGuard.hasGroup(authentication, 'OPERATIONS') or @permissionGuard.hasGroup(authentication, 'AUCTION') or @permissionGuard.isActiveAdmin(authentication)")
    @Operation(summary = "Tìm kiếm và lọc danh sách hàng lưu ký trong kho")
    public ResponseEntity<ApiResponse<PageResponseDTO<InventoryItemSummaryDTO>>> searchItems(
            @RequestParam(required = false) String warehouseId,
            @RequestParam(required = false) String zoneId,
            @RequestParam(required = false) String categoryId,
            @RequestParam(required = false) WarehouseEnums.PhysicalCustodyStatus custodyStatus,
            @RequestParam(required = false) WarehouseEnums.InspectionStatus inspectionStatus,
            @RequestParam(required = false) String auctionStatus,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Danh sách hàng lưu ký",
                warehouseService.searchInventory(warehouseId, zoneId, categoryId, custodyStatus, inspectionStatus, auctionStatus, search, page, size)));
    }

    @GetMapping("/items/{inventoryItemId}")
    @PreAuthorize("@permissionGuard.hasGroup(authentication, 'OPERATIONS') or @permissionGuard.hasGroup(authentication, 'AUCTION') or @permissionGuard.hasGroup(authentication, 'SUPPORT') or @permissionGuard.isActiveAdmin(authentication)")
    @Operation(summary = "Chi tiết đầy đủ một vật phẩm lưu ký trong kho")
    public ResponseEntity<ApiResponse<InventoryItemDetailDTO>> getItemDetail(@PathVariable String inventoryItemId) {
        return ResponseEntity.ok(ApiResponse.ok("Chi tiết vật phẩm kho", warehouseService.getInventoryItemDetail(inventoryItemId)));
    }

    @GetMapping("/items/{inventoryItemId}/evidence/{evidenceId}")
    @PreAuthorize("@permissionGuard.hasGroup(authentication, 'OPERATIONS') or @permissionGuard.hasGroup(authentication, 'AUCTION') or @permissionGuard.hasGroup(authentication, 'SUPPORT') or @permissionGuard.isActiveAdmin(authentication)")
    @Operation(summary = "Tra cứu một ảnh bằng chứng kho thuộc vật phẩm")
    public ResponseEntity<ApiResponse<EvidenceDTO>> getEvidence(
            @PathVariable String inventoryItemId,
            @PathVariable String evidenceId
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Ảnh bằng chứng kho", warehouseService.getEvidenceById(inventoryItemId, evidenceId)));
    }

    @GetMapping("/items/{inventoryItemId}/suggested-locations")
    @PreAuthorize("@permissionGuard.hasGroup(authentication, 'OPERATIONS') or @permissionGuard.isActiveAdmin(authentication)")
    @Operation(summary = "Gợi ý các ô lưu trữ phù hợp danh mục và còn sức chứa")
    public ResponseEntity<ApiResponse<List<StorageLocationDTO>>> getSuggestedLocations(
            @PathVariable String inventoryItemId,
            @RequestParam(required = false) String warehouseId
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Danh sách ô gợi ý", warehouseService.getSuggestedLocationsForItem(inventoryItemId, warehouseId)));
    }

    @GetMapping("/inbound-queue")
    @PreAuthorize("@permissionGuard.hasGroup(authentication, 'OPERATIONS') or @permissionGuard.isActiveAdmin(authentication)")
    @Operation(summary = "Hàng đợi ký gửi PREMIUM đủ điều kiện nhập kho vật lý")
    public ResponseEntity<ApiResponse<List<EligibleInboundItemDTO>>> getInboundQueue() {
        return ResponseEntity.ok(ApiResponse.ok("Hàng đợi tiếp nhận nhập kho", warehouseService.getEligibleInboundQueue()));
    }

    @GetMapping("/outbound-queue")
    @PreAuthorize("@permissionGuard.hasGroup(authentication, 'OPERATIONS') or @permissionGuard.isActiveAdmin(authentication)")
    @Operation(summary = "Hàng đợi vật phẩm đủ điều kiện chuẩn bị xuất kho")
    public ResponseEntity<ApiResponse<List<EligibleOutboundItemDTO>>> getOutboundQueue() {
        return ResponseEntity.ok(ApiResponse.ok("Hàng đợi xuất kho", warehouseService.getEligibleOutboundQueue()));
    }

    @GetMapping("/reconciliations")
    @PreAuthorize("@permissionGuard.hasGroup(authentication, 'OPERATIONS') or @permissionGuard.isActiveAdmin(authentication)")
    @Operation(summary = "Danh sách phiếu kiểm kê và sai lệch tồn kho")
    public ResponseEntity<ApiResponse<List<ReconciliationDTO>>> listReconciliations(
            @RequestParam(defaultValue = "false") boolean openOnly
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Danh sách kiểm kê kho", warehouseService.listReconciliations(openOnly)));
    }

    @GetMapping("/readiness")
    @PreAuthorize("@permissionGuard.hasGroup(authentication, 'OPERATIONS') or @permissionGuard.hasGroup(authentication, 'AUCTION') or @permissionGuard.isActiveAdmin(authentication)")
    @Operation(summary = "Trạng thái sẵn sàng kho cho đội ngũ AUCTION lập lịch đấu giá")
    public ResponseEntity<ApiResponse<List<AuctionReadinessDTO>>> listAuctionReadiness() {
        return ResponseEntity.ok(ApiResponse.ok("Trạng thái sẵn sàng đấu giá từ kho", warehouseService.listAuctionReadiness()));
    }

    @GetMapping("/consignments/{consignmentRequestId}/readiness")
    @PreAuthorize("@permissionGuard.hasGroup(authentication, 'OPERATIONS') or @permissionGuard.hasGroup(authentication, 'AUCTION') or @permissionGuard.isActiveAdmin(authentication)")
    @Operation(summary = "Trạng thái sẵn sàng kho của một hồ sơ ký gửi cụ thể")
    public ResponseEntity<ApiResponse<AuctionReadinessDTO>> getConsignmentReadiness(@PathVariable String consignmentRequestId) {
        return ResponseEntity.ok(ApiResponse.ok("Trạng thái sẵn sàng kho", warehouseService.getAuctionReadinessForConsignment(consignmentRequestId)));
    }

    @GetMapping("/audit-events")
    @PreAuthorize("@permissionGuard.hasGroup(authentication, 'OPERATIONS') or @permissionGuard.isActiveAdmin(authentication)")
    @Operation(summary = "Nhật ký kiểm toán hoạt động kho")
    public ResponseEntity<ApiResponse<PageResponseDTO<AuditEventDTO>>> getAuditEvents(
            @RequestParam(required = false) String warehouseId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Nhật ký kiểm toán kho", warehouseService.getAuditEvents(warehouseId, page, size)));
    }

    @GetMapping("/invariants/occupancy")
    @PreAuthorize("@permissionGuard.hasGroup(authentication, 'OPERATIONS') or @permissionGuard.isActiveAdmin(authentication)")
    @Operation(summary = "Đối chiếu tính toàn vẹn sức chứa ô lưu trữ theo tồn kho thực tế")
    public ResponseEntity<ApiResponse<List<OccupancyMismatchDTO>>> verifyOccupancyInvariants() {
        return ResponseEntity.ok(ApiResponse.ok("Kết quả đối chiếu sức chứa kho", warehouseService.verifyOccupancyInvariants()));
    }

    // ==================== OPERATIONS-ONLY PHYSICAL CUSTODY MUTATIONS ====================

    @PostMapping("/inbound/{consignmentRequestId}/receive")
    @PreAuthorize("@permissionGuard.can(authentication, 'WAREHOUSE_RECEIVE')")
    @Operation(summary = "Tiếp nhận nhập kho ký gửi PREMIUM, kiểm định ban đầu, lưu ảnh và tùy chọn xếp ô")
    public ResponseEntity<ApiResponse<InventoryItemDetailDTO>> receiveInbound(
            @PathVariable String consignmentRequestId,
            @Valid @RequestBody WarehouseInboundReceiveRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Tiếp nhận nhập kho thành công",
                warehouseService.receiveInboundConsignment(principal.getId(), consignmentRequestId, req)));
    }

    @PostMapping("/items/{inventoryItemId}/inspections")
    @PreAuthorize("@permissionGuard.can(authentication, 'WAREHOUSE_INSPECT')")
    @Operation(summary = "Ghi nhận kiểm định / tái kiểm định / đánh dấu sai lệch hoặc cách ly")
    public ResponseEntity<ApiResponse<InventoryItemDetailDTO>> recordInspection(
            @PathVariable String inventoryItemId,
            @Valid @RequestBody WarehouseInspectionRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Ghi nhận kiểm định thành công",
                warehouseService.recordInspection(principal.getId(), inventoryItemId, req)));
    }

    @PostMapping("/items/{inventoryItemId}/evidence")
    @PreAuthorize("@permissionGuard.can(authentication, 'WAREHOUSE_INSPECT')")
    @Operation(summary = "Tải lên ảnh bằng chứng tình trạng hiện vật")
    public ResponseEntity<ApiResponse<EvidenceDTO>> addEvidence(
            @PathVariable String inventoryItemId,
            @Valid @RequestBody EvidencePayload req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Lưu ảnh bằng chứng thành công",
                warehouseService.addEvidence(principal.getId(), inventoryItemId, req)));
    }

    @PatchMapping("/items/{inventoryItemId}/evidence/{evidenceId}/visibility")
    @PreAuthorize("@permissionGuard.can(authentication, 'WAREHOUSE_INSPECT')")
    @Operation(summary = "Bật/tắt quyền xem ảnh bằng chứng cho Người bán")
    public ResponseEntity<ApiResponse<EvidenceDTO>> updateEvidenceVisibility(
            @PathVariable String inventoryItemId,
            @PathVariable String evidenceId,
            @Valid @RequestBody EvidenceVisibilityUpdateRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật quyền chia sẻ ảnh bằng chứng thành công",
                warehouseService.updateEvidenceVisibility(principal.getId(), inventoryItemId, evidenceId, req.sellerVisible())));
    }

    @PostMapping("/items/{inventoryItemId}/allocate")
    @PreAuthorize("@permissionGuard.can(authentication, 'WAREHOUSE_ALLOCATE')")
    @Operation(summary = "Xếp hiện vật vào ô lưu trữ phù hợp danh mục")
    public ResponseEntity<ApiResponse<InventoryItemDetailDTO>> allocateLocation(
            @PathVariable String inventoryItemId,
            @Valid @RequestBody LocationAllocateRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Xếp vị trí lưu trữ thành công",
                warehouseService.allocateLocation(principal.getId(), inventoryItemId, req)));
    }

    @PostMapping("/items/{inventoryItemId}/move")
    @PreAuthorize("@permissionGuard.can(authentication, 'WAREHOUSE_MOVE')")
    @Operation(summary = "Điều chuyển hiện vật giữa các ô trong cùng một kho hoặc đưa vào khu cách ly")
    public ResponseEntity<ApiResponse<InventoryItemDetailDTO>> moveItem(
            @PathVariable String inventoryItemId,
            @Valid @RequestBody InventoryMoveRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Điều chuyển nội bộ thành công",
                warehouseService.moveInventoryItem(principal.getId(), inventoryItemId, req)));
    }

    @PostMapping("/items/{inventoryItemId}/inter-warehouse-transfer")
    @PreAuthorize("@permissionGuard.can(authentication, 'WAREHOUSE_MOVE')")
    @Operation(summary = "Yêu cầu chuyển kho liên cơ sở (bị khóa theo chính sách hiện hành)")
    public ResponseEntity<ApiResponse<InventoryItemDetailDTO>> requestInterWarehouseTransfer(
            @PathVariable String inventoryItemId,
            @Valid @RequestBody InterWarehouseTransferRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Yêu cầu chuyển kho",
                warehouseService.requestInterWarehouseTransfer(principal.getId(), inventoryItemId, req)));
    }

    @PostMapping("/items/{inventoryItemId}/reconciliations")
    @PreAuthorize("@permissionGuard.can(authentication, 'WAREHOUSE_RECONCILE')")
    @Operation(summary = "Thực hiện kiểm kê định kỳ hoặc ghi nhận sai lệch vị trí/số lượng/tình trạng")
    public ResponseEntity<ApiResponse<ReconciliationDTO>> createReconciliation(
            @PathVariable String inventoryItemId,
            @Valid @RequestBody ReconciliationCreateRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Ghi nhận kiểm kê thành công",
                warehouseService.createReconciliation(principal.getId(), inventoryItemId, req)));
    }

    @PostMapping("/reconciliations/{reconciliationId}/resolve")
    @PreAuthorize("@permissionGuard.can(authentication, 'WAREHOUSE_RECONCILE')")
    @Operation(summary = "Xử lý hoặc chuyển điều tra sai lệch kiểm kê")
    public ResponseEntity<ApiResponse<ReconciliationDTO>> resolveReconciliation(
            @PathVariable String reconciliationId,
            @Valid @RequestBody ReconciliationResolveRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật xử lý sai lệch thành công",
                warehouseService.resolveReconciliation(principal.getId(), reconciliationId, req)));
    }

    @PostMapping("/items/{inventoryItemId}/outbound/prepare")
    @PreAuthorize("@permissionGuard.can(authentication, 'WAREHOUSE_OUTBOUND')")
    @Operation(summary = "Lấy hàng và lập phiếu chuẩn bị xuất kho (đơn trúng đấu giá hoặc trả người bán)")
    public ResponseEntity<ApiResponse<OutboundRecordDTO>> prepareOutbound(
            @PathVariable String inventoryItemId,
            @Valid @RequestBody OutboundPrepareRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Khởi tạo phiếu xuất kho thành công",
                warehouseService.prepareOutbound(principal.getId(), inventoryItemId, req)));
    }

    @PostMapping("/outbound/{outboundRecordId}/pack")
    @PreAuthorize("@permissionGuard.can(authentication, 'WAREHOUSE_OUTBOUND')")
    @Operation(summary = "Xác nhận đóng gói kiện hàng xuất kho")
    public ResponseEntity<ApiResponse<OutboundRecordDTO>> markOutboundPacked(
            @PathVariable String outboundRecordId,
            @RequestBody(required = false) OutboundHandoverRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Đã xác nhận đóng gói xuất kho",
                warehouseService.markOutboundPacked(principal.getId(), outboundRecordId, req)));
    }

    @PostMapping("/outbound/{outboundRecordId}/handover")
    @PreAuthorize("@permissionGuard.can(authentication, 'WAREHOUSE_OUTBOUND')")
    @Operation(summary = "Hoàn tất bàn giao xuất kho và giải phóng ô lưu trữ")
    public ResponseEntity<ApiResponse<OutboundRecordDTO>> completeOutboundHandover(
            @PathVariable String outboundRecordId,
            @RequestBody(required = false) OutboundHandoverRequest req,
            @AuthenticationPrincipal SecurityUserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Hoàn tất bàn giao xuất kho thành công",
                warehouseService.completeOutboundHandover(principal.getId(), outboundRecordId, req)));
    }
}
