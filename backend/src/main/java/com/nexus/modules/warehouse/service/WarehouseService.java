package com.nexus.modules.warehouse.service;

import com.nexus.modules.warehouse.domain.WarehouseEnums;
import com.nexus.modules.warehouse.dto.WarehouseRequestDTOs.*;
import com.nexus.modules.warehouse.dto.WarehouseResponseDTOs.*;

import java.util.List;

public interface WarehouseService {

    WarehouseMatrixDTO getWarehouseMatrix(String warehouseId, String categoryId, String search);

    PageResponseDTO<InventoryItemSummaryDTO> searchInventory(
            String warehouseId,
            String zoneId,
            String categoryId,
            WarehouseEnums.PhysicalCustodyStatus custodyStatus,
            WarehouseEnums.InspectionStatus inspectionStatus,
            String auctionStatus,
            String search,
            int page,
            int size
    );

    InventoryItemDetailDTO getInventoryItemDetail(String inventoryItemId);

    List<EligibleInboundItemDTO> getEligibleInboundQueue();

    InventoryItemDetailDTO receiveInboundConsignment(String staffUserId, String consignmentRequestId, WarehouseInboundReceiveRequest req);

    InventoryItemDetailDTO recordInspection(String staffUserId, String inventoryItemId, WarehouseInspectionRequest req);

    EvidenceDTO addEvidence(String staffUserId, String inventoryItemId, EvidencePayload req);

    EvidenceDTO getEvidenceById(String inventoryItemId, String evidenceId);

    EvidenceDTO updateEvidenceVisibility(String staffUserId, String inventoryItemId, String evidenceId, boolean sellerVisible);

    List<OccupancyMismatchDTO> verifyOccupancyInvariants();

    List<StorageLocationDTO> getSuggestedLocationsForItem(String inventoryItemId, String warehouseId);

    InventoryItemDetailDTO allocateLocation(String staffUserId, String inventoryItemId, LocationAllocateRequest req);

    InventoryItemDetailDTO moveInventoryItem(String staffUserId, String inventoryItemId, InventoryMoveRequest req);

    InventoryItemDetailDTO requestInterWarehouseTransfer(String staffUserId, String inventoryItemId, InterWarehouseTransferRequest req);

    ReconciliationDTO createReconciliation(String staffUserId, String inventoryItemId, ReconciliationCreateRequest req);

    ReconciliationDTO resolveReconciliation(String staffUserId, String reconciliationId, ReconciliationResolveRequest req);

    List<ReconciliationDTO> listReconciliations(boolean openOnly);

    List<EligibleOutboundItemDTO> getEligibleOutboundQueue();

    OutboundRecordDTO prepareOutbound(String staffUserId, String inventoryItemId, OutboundPrepareRequest req);

    OutboundRecordDTO markOutboundPacked(String staffUserId, String outboundRecordId, OutboundHandoverRequest req);

    OutboundRecordDTO completeOutboundHandover(String staffUserId, String outboundRecordId, OutboundHandoverRequest req);

    List<AuctionReadinessDTO> listAuctionReadiness();

    AuctionReadinessDTO getAuctionReadinessForConsignment(String consignmentRequestId);

    SellerCustodyViewDTO getSellerCustodyView(String sellerUserId, String consignmentRequestId);

    PageResponseDTO<AuditEventDTO> getAuditEvents(String warehouseId, int page, int size);
}
