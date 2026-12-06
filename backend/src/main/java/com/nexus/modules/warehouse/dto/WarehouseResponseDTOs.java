package com.nexus.modules.warehouse.dto;

import com.nexus.modules.warehouse.domain.WarehouseEnums;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;

public final class WarehouseResponseDTOs {
    private WarehouseResponseDTOs() {}

    public record WarehouseSummaryDTO(
            String id,
            String code,
            String name,
            String description,
            String syntheticRegionLabel,
            WarehouseEnums.WarehouseStatus status,
            long zoneCount,
            long locationCount,
            long totalCapacity,
            long occupiedCapacity,
            long activeItemCount,
            Instant createdAt,
            Instant updatedAt,
            long unavailableLocationCount
    ) {
        public WarehouseSummaryDTO(
                String id, String code, String name, String description, String syntheticRegionLabel,
                WarehouseEnums.WarehouseStatus status, long zoneCount, long locationCount,
                long totalCapacity, long occupiedCapacity, long activeItemCount,
                Instant createdAt, Instant updatedAt
        ) {
            this(id, code, name, description, syntheticRegionLabel, status, zoneCount, locationCount,
                    totalCapacity, occupiedCapacity, activeItemCount, createdAt, updatedAt, 0L);
        }
    }

    public record StorageLocationDTO(
            String id,
            String warehouseId,
            String zoneId,
            String zoneCode,
            String zoneName,
            String locationCode,
            String rackCode,
            String shelfCode,
            String cellCode,
            WarehouseEnums.StorageType locationType,
            int capacity,
            int currentOccupancy,
            int remainingCapacity,
            WarehouseEnums.StorageLocationStatus status,
            Instant lastVerifiedAt,
            String notes,
            List<InventoryItemSummaryDTO> items
    ) {}

    public record WarehouseZoneDTO(
            String id,
            String warehouseId,
            String code,
            String name,
            WarehouseEnums.StorageType storageType,
            int maxCapacity,
            boolean active,
            String description,
            Set<String> allowedCategoryIds,
            List<String> allowedCategoryNames,
            long totalCapacity,
            long occupiedCapacity,
            long availableCellCount,
            List<StorageLocationDTO> locations
    ) {}

    public record WarehouseKpiDTO(
            long awaitingInbound,
            long receivedPendingPutaway,
            long storedCount,
            long inMovementCount,
            long outboundPrepCount,
            long releasedCount,
            long returnedCount,
            long attentionRequiredCount,
            long quarantinedCount,
            long totalCapacity,
            long occupiedCapacity,
            double utilizationPercent
    ) {}

    public record WarehouseMatrixDTO(
            WarehouseSummaryDTO warehouse,
            WarehouseKpiDTO kpis,
            List<WarehouseZoneDTO> zones
    ) {}

    public record InventoryItemSummaryDTO(
            String id,
            String consignmentRequestId,
            String productId,
            String productName,
            String productImageUrl,
            String sellerId,
            String sellerName,
            String categoryId,
            String categoryName,
            String warehouseId,
            String warehouseCode,
            String zoneId,
            String zoneCode,
            String locationId,
            String locationCode,
            int expectedQuantity,
            int receivedQuantity,
            int physicalQuantity,
            WarehouseEnums.PhysicalCustodyStatus custodyStatus,
            WarehouseEnums.InspectionStatus inspectionStatus,
            String conditionGrade,
            String serialNumber,
            String consignmentStatus,
            String auctionId,
            String auctionStatus,
            String orderId,
            String orderStatus,
            String paymentStatus,
            String shippingStatus,
            String inboundTrackingNumber,
            String inboundCarrier,
            boolean auctionSchedulingReady,
            List<String> readinessBlockers,
            long evidenceCount,
            Instant receivedAt,
            Instant storedAt,
            Instant lastVerifiedAt,
            Instant releasedAt,
            Instant updatedAt
    ) {}

    public record InspectionDTO(
            String id,
            String inventoryItemId,
            WarehouseEnums.InspectionType inspectionType,
            String inspectorId,
            String inspectorName,
            String conditionGrade,
            String packagingCondition,
            boolean accessoriesVerified,
            String observations,
            String discrepancySummary,
            WarehouseEnums.InspectionOutcome outcome,
            Instant inspectedAt
    ) {}

    public record EvidenceDTO(
            String id,
            String inventoryItemId,
            String inspectionId,
            WarehouseEnums.EvidenceType evidenceType,
            String fileUrl,
            String mimeType,
            Long fileSizeBytes,
            String caption,
            boolean sellerVisible,
            String uploadedBy,
            Instant uploadedAt
    ) {}

    public record MovementDTO(
            String id,
            String inventoryItemId,
            String fromLocationId,
            String fromLocationCode,
            String toLocationId,
            String toLocationCode,
            WarehouseEnums.InventoryMovementType movementType,
            int quantity,
            String reason,
            String status,
            String performedBy,
            String performedByName,
            String notes,
            Instant createdAt
    ) {}

    public record ReconciliationDTO(
            String id,
            String inventoryItemId,
            String productName,
            String locationId,
            String locationCode,
            int expectedQuantity,
            int countedQuantity,
            boolean locationMatched,
            boolean conditionChanged,
            WarehouseEnums.ReconciliationDiscrepancyType discrepancyType,
            WarehouseEnums.ReconciliationStatus status,
            String notes,
            String resolutionNotes,
            String verifiedBy,
            String verifiedByName,
            String resolvedBy,
            Instant verifiedAt,
            Instant resolvedAt,
            Integer currentPhysicalQuantity,
            String currentLocationCode,
            WarehouseEnums.PhysicalCustodyStatus currentCustodyStatus,
            WarehouseEnums.InspectionStatus currentInspectionStatus
    ) {}

    public record OutboundRecordDTO(
            String id,
            String inventoryItemId,
            String productName,
            WarehouseEnums.OutboundType outboundType,
            String orderId,
            String orderStatus,
            String paymentStatus,
            String shipmentId,
            String trackingCode,
            WarehouseEnums.OutboundStatus status,
            String pickedBy,
            String packedBy,
            String releasedBy,
            boolean conditionRecheckPassed,
            String packingEvidenceUrl,
            String handoverReference,
            String notes,
            Instant pickedAt,
            Instant packedAt,
            Instant releasedAt,
            Instant createdAt
    ) {}

    public record AuditEventDTO(
            String id,
            String warehouseId,
            String inventoryItemId,
            String actorId,
            String actorName,
            String actorRole,
            String eventType,
            String summary,
            String details,
            Instant createdAt
    ) {}

    public record InventoryItemDetailDTO(
            InventoryItemSummaryDTO item,
            String productDescription,
            String productBrand,
            BigDecimal productPrice,
            String conditionNotes,
            String accessoriesNotes,
            String receiptId,
            String responsibleStaffId,
            String responsibleStaffName,
            List<InspectionDTO> inspections,
            List<EvidenceDTO> evidence,
            List<MovementDTO> movements,
            List<ReconciliationDTO> reconciliations,
            List<OutboundRecordDTO> outboundRecords,
            List<AuditEventDTO> auditEvents
    ) {}

    public record EligibleInboundItemDTO(
            String consignmentRequestId,
            String productId,
            String productName,
            String productImageUrl,
            String categoryId,
            String categoryName,
            String sellerId,
            String sellerName,
            String consignmentStatus,
            String feePolicyStatus,
            String inboundTrackingNumber,
            String inboundCarrier,
            boolean hasReceipt,
            String receiptStatus,
            String existingInventoryItemId,
            Instant updatedAt
    ) {}

    public record EligibleOutboundItemDTO(
            String inventoryItemId,
            String consignmentRequestId,
            String productId,
            String productName,
            String productImageUrl,
            String locationCode,
            WarehouseEnums.PhysicalCustodyStatus custodyStatus,
            WarehouseEnums.InspectionStatus inspectionStatus,
            WarehouseEnums.OutboundType suggestedOutboundType,
            String orderId,
            String orderStatus,
            String paymentStatus,
            String shippingStatus,
            String trackingCode,
            boolean eligibleForOutbound,
            List<String> blockers,
            OutboundRecordDTO activeOutboundRecord
    ) {}

    public record AuctionReadinessDTO(
            String consignmentRequestId,
            String inventoryItemId,
            String productId,
            String productName,
            String categoryName,
            WarehouseEnums.PhysicalCustodyStatus custodyStatus,
            WarehouseEnums.InspectionStatus inspectionStatus,
            String locationCode,
            boolean physicalCustodyConfirmed,
            boolean readyForAuction,
            List<String> blockers,
            Instant receivedAt,
            Instant storedAt,
            String productImageUrl,
            String consignmentStatus,
            String auctionId,
            String auctionStatus
    ) {}

    public record OccupancyMismatchDTO(
            String locationId,
            String locationCode,
            int storedOccupancy,
            long actualAssignedItems
    ) {}

    /**
     * Privacy-filtered Seller Custody View.
     * STRICTLY EXCLUDES internal warehouseId, zoneId, locationId, locationCode, rack/shelf/cell.
     */
    public record SellerCustodyViewDTO(
            String consignmentRequestId,
            String productId,
            String productName,
            String serviceType,
            WarehouseEnums.PhysicalCustodyStatus custodyStatus,
            WarehouseEnums.InspectionStatus inspectionStatus,
            String conditionGrade,
            String conditionSummary,
            String accessoriesSummary,
            boolean physicalCustodyConfirmed,
            boolean discrepancyOpen,
            Instant receivedAt,
            Instant storedAt,
            Instant lastVerifiedAt,
            Instant releasedAt,
            List<SellerEvidenceDTO> permittedEvidence
    ) {}

    public record SellerEvidenceDTO(
            String id,
            WarehouseEnums.EvidenceType evidenceType,
            String fileUrl,
            String caption,
            Instant uploadedAt
    ) {}

    public record PageResponseDTO<T>(
            List<T> content,
            int page,
            int size,
            long totalElements,
            int totalPages
    ) {}
}
