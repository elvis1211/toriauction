package com.nexus.modules.warehouse.domain;

public final class WarehouseEnums {
    private WarehouseEnums() {}

    public enum WarehouseStatus {
        ACTIVE, INACTIVE, MAINTENANCE
    }

    public enum StorageType {
        PROTECTED_COMPARTMENT,
        STANDARD_SHELF,
        LARGE_BAY,
        OVERSIZED_BAY,
        SECURE_VAULT,
        INSPECTION_AREA,
        INBOUND_STAGING,
        QUARANTINE_AREA,
        OUTBOUND_STAGING
    }

    public enum StorageLocationStatus {
        AVAILABLE, RESERVED, OCCUPIED, UNAVAILABLE
    }

    public enum PhysicalCustodyStatus {
        AWAITING_INBOUND,
        RECEIVED,
        STORED,
        IN_MOVEMENT,
        OUTBOUND_PREP,
        RELEASED,
        RETURNED,
        RETURNED_TO_SELLER
    }

    public enum InspectionStatus {
        PENDING_INSPECTION,
        INSPECTED,
        REINSPECTION_REQUIRED,
        DISCREPANCY_DETECTED,
        QUARANTINED
    }

    public enum InspectionType {
        INTAKE, PERIODIC, REINSPECTION, PRE_OUTBOUND, RETURN_CHECK
    }

    public enum InspectionOutcome {
        PASSED, REINSPECTION_REQUIRED, DISCREPANCY_DETECTED, QUARANTINED
    }

    public enum EvidenceType {
        INBOUND_PACKAGING,
        FRONT_VIEW,
        REAR_VIEW,
        SIDE_VIEW,
        SERIAL_MODEL,
        ACCESSORIES,
        VISIBLE_DAMAGE,
        INSPECTION_DETAIL,
        OUTBOUND_PACKAGING,
        RETURN_CONDITION
    }

    public enum InventoryMovementType {
        INBOUND_PUTAWAY,
        INTERNAL_RELOCATION,
        QUARANTINE_MOVE,
        OUTBOUND_PREP,
        OUTBOUND_RELEASE,
        RETURN_TO_SELLER,
        BUYER_RETURN_INTAKE
    }

    public enum ReconciliationDiscrepancyType {
        NONE,
        QUANTITY_MISMATCH,
        WRONG_LOCATION,
        CONDITION_CHANGE,
        MISSING_ACCESSORIES,
        INVESTIGATION_REQUIRED
    }

    public enum ReconciliationStatus {
        VERIFIED,
        DISCREPANCY_OPEN,
        REINSPECTION_REQUESTED,
        INVESTIGATION_FLAGGED,
        RESOLVED
    }

    public enum OutboundType {
        ORDER_FULFILLMENT,
        RETURN_TO_SELLER
    }

    public enum OutboundStatus {
        PICKING,
        PACKED,
        HANDED_OVER,
        RELEASED,
        CANCELLED
    }
}
