package com.nexus.modules.warehouse.dto;

import com.nexus.modules.warehouse.domain.WarehouseEnums;
import jakarta.validation.constraints.*;

import java.util.List;
import java.util.Set;

public final class WarehouseRequestDTOs {
    private WarehouseRequestDTOs() {}

    public record WarehouseCreateRequest(
            @NotBlank @Size(max = 30) String code,
            @NotBlank @Size(max = 150) String name,
            @Size(max = 1000) String description,
            @Size(max = 150) String syntheticRegionLabel
    ) {}

    public record WarehouseUpdateRequest(
            @Size(max = 150) String name,
            @Size(max = 1000) String description,
            @Size(max = 150) String syntheticRegionLabel,
            WarehouseEnums.WarehouseStatus status
    ) {}

    public record ZoneCreateRequest(
            @NotBlank @Size(max = 20) String code,
            @NotBlank @Size(max = 120) String name,
            @NotNull WarehouseEnums.StorageType storageType,
            @Min(1) @Max(10000) int maxCapacity,
            @Size(max = 1000) String description,
            Set<String> allowedCategoryIds
    ) {}

    public record ZoneUpdateRequest(
            @Size(max = 120) String name,
            WarehouseEnums.StorageType storageType,
            @Min(1) @Max(10000) Integer maxCapacity,
            Boolean active,
            @Size(max = 1000) String description,
            Set<String> allowedCategoryIds
    ) {}

    public record LocationCreateRequest(
            @NotBlank @Size(max = 16) String rackCode,
            @NotBlank @Size(max = 16) String shelfCode,
            @NotBlank @Size(max = 16) String cellCode,
            WarehouseEnums.StorageType locationType,
            @Min(1) @Max(100) int capacity,
            @Size(max = 500) String notes
    ) {}

    public record LocationBatchCreateRequest(
            @NotBlank @Size(max = 16) String rackCode,
            @Min(1) @Max(20) int shelfCount,
            @Min(1) @Max(20) int cellsPerShelf,
            WarehouseEnums.StorageType locationType,
            @Min(1) @Max(100) int capacityPerCell
    ) {}

    public record LocationStatusUpdateRequest(
            @NotNull WarehouseEnums.StorageLocationStatus status,
            @Size(max = 500) String notes,
            @Min(1) @Max(100) Integer capacity
    ) {
        public LocationStatusUpdateRequest(WarehouseEnums.StorageLocationStatus status, String notes) {
            this(status, notes, null);
        }
    }

    public record EvidenceVisibilityUpdateRequest(
            @NotNull Boolean sellerVisible
    ) {}

    public record EvidencePayload(
            @NotNull WarehouseEnums.EvidenceType evidenceType,
            @NotBlank String fileUrl,
            @Size(max = 500) String caption,
            Boolean sellerVisible
    ) {}

    public record WarehouseInboundReceiveRequest(
            @NotBlank @Size(max = 50) String conditionGrade,
            @NotBlank @Size(max = 2000) String conditionNotes,
            @Size(max = 1000) String accessoriesNotes,
            @Size(max = 100) String packagingCondition,
            @Min(1) @Max(1000) int receivedQuantity,
            @Size(max = 100) String serialNumber,
            boolean hasDiscrepancy,
            @Size(max = 2000) String discrepancyNotes,
            String targetLocationId,
            List<EvidencePayload> evidence
    ) {}

    public record WarehouseInspectionRequest(
            @NotNull WarehouseEnums.InspectionType inspectionType,
            @NotBlank @Size(max = 50) String conditionGrade,
            @Size(max = 100) String packagingCondition,
            boolean accessoriesVerified,
            @NotBlank @Size(max = 2000) String observations,
            @Size(max = 2000) String discrepancySummary,
            @NotNull WarehouseEnums.InspectionOutcome outcome,
            List<EvidencePayload> evidence
    ) {}

    public record LocationAllocateRequest(
            @NotBlank String locationId,
            @Size(max = 1000) String notes
    ) {}

    public record InventoryMoveRequest(
            @NotBlank String toLocationId,
            @NotBlank @Size(min = 5, max = 1000) String reason,
            WarehouseEnums.InventoryMovementType movementType,
            @Size(max = 1000) String notes
    ) {}

    public record ReconciliationCreateRequest(
            @Min(0) @Max(1000) int countedQuantity,
            boolean locationMatched,
            boolean conditionChanged,
            @NotNull WarehouseEnums.ReconciliationDiscrepancyType discrepancyType,
            @Size(max = 2000) String notes
    ) {}

    public record ReconciliationResolveRequest(
            @NotNull WarehouseEnums.ReconciliationStatus status,
            @NotBlank @Size(min = 5, max = 2000) String resolutionNotes,
            Boolean clearItemDiscrepancy
    ) {}

    public record OutboundPrepareRequest(
            @NotNull WarehouseEnums.OutboundType outboundType,
            String orderId,
            boolean conditionRecheckPassed,
            String packingEvidenceUrl,
            @Size(max = 1000) String notes
    ) {}

    public record OutboundHandoverRequest(
            @Size(max = 100) String handoverReference,
            String packingEvidenceUrl,
            @Size(max = 1000) String notes
    ) {}

    public record InterWarehouseTransferRequest(
            @NotBlank String targetWarehouseId,
            @Size(max = 1000) String reason
    ) {}
}
