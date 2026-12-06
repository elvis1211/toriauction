package com.nexus.modules.warehouse.service;

import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import com.nexus.modules.auction.domain.Auction;
import com.nexus.modules.auction.domain.AuctionStatus;
import com.nexus.modules.auction.repository.AuctionRepository;
import com.nexus.modules.catalog.domain.Category;
import com.nexus.modules.catalog.repository.CategoryRepository;
import com.nexus.modules.consignment.domain.*;
import com.nexus.modules.consignment.dto.WarehouseReceiptCreateRequest;
import com.nexus.modules.consignment.repository.ConsignmentRequestRepository;
import com.nexus.modules.consignment.repository.WarehouseMovementRepository;
import com.nexus.modules.consignment.repository.WarehouseReceiptRepository;
import com.nexus.modules.consignment.service.ConsignmentService;
import com.nexus.modules.order.domain.*;
import com.nexus.modules.order.repository.OrderRepository;
import com.nexus.modules.order.repository.ShipmentRepository;
import com.nexus.modules.product.domain.Product;
import com.nexus.modules.product.repository.ProductRepository;
import com.nexus.modules.task.domain.StaffGroup;
import com.nexus.modules.task.repository.StaffGroupMembershipRepository;
import com.nexus.modules.user.domain.User;
import com.nexus.modules.user.repository.UserRepository;
import com.nexus.modules.warehouse.domain.*;
import com.nexus.modules.warehouse.dto.WarehouseRequestDTOs.*;
import com.nexus.modules.warehouse.dto.WarehouseResponseDTOs.*;
import com.nexus.modules.warehouse.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Lazy;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class WarehouseServiceImpl implements WarehouseService, WarehouseLifecycleHook {

    private static final Logger log = LoggerFactory.getLogger(WarehouseServiceImpl.class);

    private final WarehouseRepository warehouseRepository;
    private final WarehouseZoneRepository zoneRepository;
    private final WarehouseStorageLocationRepository locationRepository;
    private final WarehouseInventoryItemRepository inventoryItemRepository;
    private final WarehouseInspectionRepository inspectionRepository;
    private final WarehouseEvidenceRepository evidenceRepository;
    private final WarehouseInventoryMovementRepository movementRepository;
    private final WarehouseReconciliationRepository reconciliationRepository;
    private final WarehouseOutboundRecordRepository outboundRepository;
    private final WarehouseAuditEventRepository auditEventRepository;
    private final WarehouseEvidenceValidator evidenceValidator;

    private final ConsignmentRequestRepository consignmentRequestRepository;
    private final WarehouseReceiptRepository warehouseReceiptRepository;
    private final WarehouseMovementRepository legacyMovementRepository;
    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final AuctionRepository auctionRepository;
    private final OrderRepository orderRepository;
    private final ShipmentRepository shipmentRepository;
    private final StaffGroupMembershipRepository staffGroupMembershipRepository;
    private final ConsignmentService consignmentService;

    public WarehouseServiceImpl(
            WarehouseRepository warehouseRepository,
            WarehouseZoneRepository zoneRepository,
            WarehouseStorageLocationRepository locationRepository,
            WarehouseInventoryItemRepository inventoryItemRepository,
            WarehouseInspectionRepository inspectionRepository,
            WarehouseEvidenceRepository evidenceRepository,
            WarehouseInventoryMovementRepository movementRepository,
            WarehouseReconciliationRepository reconciliationRepository,
            WarehouseOutboundRecordRepository outboundRepository,
            WarehouseAuditEventRepository auditEventRepository,
            WarehouseEvidenceValidator evidenceValidator,
            ConsignmentRequestRepository consignmentRequestRepository,
            WarehouseReceiptRepository warehouseReceiptRepository,
            WarehouseMovementRepository legacyMovementRepository,
            ProductRepository productRepository,
            CategoryRepository categoryRepository,
            UserRepository userRepository,
            AuctionRepository auctionRepository,
            OrderRepository orderRepository,
            ShipmentRepository shipmentRepository,
            StaffGroupMembershipRepository staffGroupMembershipRepository,
            @Lazy ConsignmentService consignmentService
    ) {
        this.warehouseRepository = warehouseRepository;
        this.zoneRepository = zoneRepository;
        this.locationRepository = locationRepository;
        this.inventoryItemRepository = inventoryItemRepository;
        this.inspectionRepository = inspectionRepository;
        this.evidenceRepository = evidenceRepository;
        this.movementRepository = movementRepository;
        this.reconciliationRepository = reconciliationRepository;
        this.outboundRepository = outboundRepository;
        this.auditEventRepository = auditEventRepository;
        this.evidenceValidator = evidenceValidator;
        this.consignmentRequestRepository = consignmentRequestRepository;
        this.warehouseReceiptRepository = warehouseReceiptRepository;
        this.legacyMovementRepository = legacyMovementRepository;
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.auctionRepository = auctionRepository;
        this.orderRepository = orderRepository;
        this.shipmentRepository = shipmentRepository;
        this.staffGroupMembershipRepository = staffGroupMembershipRepository;
        this.consignmentService = consignmentService;
    }

    // ==================== LIFECYCLE HOOKS ====================

    @Override
    @Transactional
    public void onConsignmentReceiptRecorded(ConsignmentRequest cr, WarehouseReceipt receipt, String staffUserId) {
        Product product = productRepository.findById(cr.getProductId()).orElse(null);
        if (product == null) return;

        WarehouseInventoryItem item = inventoryItemRepository.findByConsignmentRequestId(cr.getId())
                .orElseGet(WarehouseInventoryItem::new);
        item.setConsignmentRequestId(cr.getId());
        item.setProductId(product.getId());
        item.setSellerId(cr.getSellerId());
        item.setCategoryId(product.getCategoryId());
        item.setReceiptId(receipt.getId());
        item.setExpectedQuantity(Math.max(1, product.getStock()));
        item.setReceivedQuantity(receipt.getQuantity());
        item.setPhysicalQuantity(receipt.getQuantity());
        item.setConditionGrade(receipt.getConditionGrade());
        item.setConditionNotes(receipt.getConditionNotes());
        item.setAccessoriesNotes(receipt.getAccessoriesNotes());
        item.setSerialNumber(receipt.getSerialNumber());
        item.setResponsibleStaffId(staffUserId);
        if (item.getReceivedAt() == null) {
            item.setReceivedAt(Instant.now());
        }
        item.setLastVerifiedAt(Instant.now());
        item.setCustodyStatus(WarehouseEnums.PhysicalCustodyStatus.RECEIVED);
        if (receipt.getReceiptStatus() == WarehouseReceiptStatus.ON_HOLD) {
            item.setInspectionStatus(WarehouseEnums.InspectionStatus.DISCREPANCY_DETECTED);
        } else {
            item.setInspectionStatus(WarehouseEnums.InspectionStatus.INSPECTED);
        }

        // Default warehouse to first ACTIVE warehouse if not yet assigned
        if (item.getWarehouseId() == null) {
            warehouseRepository.findByStatusOrderByCodeAsc(WarehouseEnums.WarehouseStatus.ACTIVE)
                    .stream().findFirst().ifPresent(w -> item.setWarehouseId(w.getId()));
        }

        WarehouseInventoryItem savedItem = inventoryItemRepository.save(item);

        // Intake inspection log
        WarehouseInspection inspection = new WarehouseInspection();
        inspection.setInventoryItemId(savedItem.getId());
        inspection.setInspectionType(WarehouseEnums.InspectionType.INTAKE);
        inspection.setInspectorId(staffUserId);
        inspection.setConditionGrade(receipt.getConditionGrade() != null ? receipt.getConditionGrade() : "GOOD");
        inspection.setAccessoriesVerified(receipt.getReceiptStatus() != WarehouseReceiptStatus.ON_HOLD);
        inspection.setObservations(receipt.getConditionNotes());
        inspection.setDiscrepancySummary(receipt.getDiscrepancyNotes());
        inspection.setOutcome(receipt.getReceiptStatus() == WarehouseReceiptStatus.ON_HOLD
                ? WarehouseEnums.InspectionOutcome.DISCREPANCY_DETECTED
                : WarehouseEnums.InspectionOutcome.PASSED);
        WarehouseInspection savedInspection = inspectionRepository.save(inspection);

        // Parse evidence URLs from legacy receipt string (comma or JSON array)
        if (receipt.getPhotoEvidenceUrls() != null && !receipt.getPhotoEvidenceUrls().isBlank()) {
            for (String url : extractUrls(receipt.getPhotoEvidenceUrls())) {
                try {
                    WarehouseEvidenceValidator.ValidatedEvidence validated = evidenceValidator.validate(url);
                    WarehouseEvidence ev = new WarehouseEvidence();
                    ev.setInventoryItemId(savedItem.getId());
                    ev.setInspectionId(savedInspection.getId());
                    ev.setEvidenceType(WarehouseEnums.EvidenceType.INBOUND_PACKAGING);
                    ev.setFileUrl(validated.normalizedUrl());
                    ev.setMimeType(validated.mimeType());
                    ev.setFileSizeBytes(validated.fileSizeBytes());
                    ev.setCaption("Ảnh nghiệm thu nhập kho");
                    ev.setSellerVisible(true);
                    ev.setUploadedBy(staffUserId);
                    evidenceRepository.save(ev);
                } catch (BusinessException ignored) {
                    log.debug("Skipped non-standard legacy receipt photo reference during WMS sync: {}", url);
                }
            }
        }

        auditEventRepository.save(WarehouseAuditEvent.of(
                savedItem.getWarehouseId(), savedItem.getId(), staffUserId, "OPERATIONS",
                "INBOUND_RECEIVED",
                "Tiếp nhận hiện vật ký gửi " + product.getName()
                        + " (Biên bản: " + (receipt.getReceiptStatus() == WarehouseReceiptStatus.ON_HOLD ? "Tạm giữ do sai khác" : "Đạt chuẩn nhập kho") + ")",
                "consignmentId=" + cr.getId() + ", qty=" + receipt.getQuantity()
        ));
    }

    @Override
    @Transactional(readOnly = true)
    public List<String> getSchedulingBlockers(String consignmentRequestId) {
        Optional<WarehouseInventoryItem> itemOpt = inventoryItemRepository.findByConsignmentRequestId(consignmentRequestId);
        if (itemOpt.isEmpty()) {
            return List.of();
        }
        WarehouseInventoryItem item = itemOpt.get();
        List<String> blockers = new ArrayList<>();
        if (item.getInspectionStatus() == WarehouseEnums.InspectionStatus.QUARANTINED) {
            blockers.add("Hiện vật đang bị cách ly tại kho, không được phép mở lịch đấu giá.");
        } else if (item.getInspectionStatus() == WarehouseEnums.InspectionStatus.DISCREPANCY_DETECTED) {
            blockers.add("Hiện vật đang có sai lệch kiểm định/kiểm kê chưa giải quyết.");
        } else if (item.getInspectionStatus() == WarehouseEnums.InspectionStatus.REINSPECTION_REQUIRED) {
            blockers.add("Hiện vật đang yêu cầu tái kiểm định tại kho.");
        }
        if (hasUnresolvedReconciliations(item.getId(), null) && blockers.isEmpty()) {
            blockers.add("Hiện vật vẫn còn biên bản sai lệch kiểm kê chưa đóng.");
        }
        if (item.getCustodyStatus() == WarehouseEnums.PhysicalCustodyStatus.RELEASED
                || item.getCustodyStatus() == WarehouseEnums.PhysicalCustodyStatus.RETURNED
                || item.getCustodyStatus() == WarehouseEnums.PhysicalCustodyStatus.RETURNED_TO_SELLER) {
            blockers.add("Hiện vật không còn nằm trong quyền lưu ký sẵn sàng đấu giá (Trạng thái kho: " + localizeCustody(item.getCustodyStatus()) + ").");
        }
        return blockers;
    }

    @Override
    @Transactional
    public void onBuyerReturnReceived(Order order, ReturnRequest returnRequest, String staffUserId) {
        if (order == null || order.getOrderType() != OrderType.PREMIUM_AUCTION) return;
        WarehouseInventoryItem item = resolveInventoryItemForOrder(order).orElse(null);
        if (item == null) return;

        // Idempotency guard: prevent duplicate return intake records for the same returnRequest
        String marker = "ReturnRequestId=" + returnRequest.getId();
        boolean alreadyRecorded = movementRepository.findByInventoryItemIdOrderByCreatedAtDesc(item.getId()).stream()
                .anyMatch(m -> m.getMovementType() == WarehouseEnums.InventoryMovementType.BUYER_RETURN_INTAKE
                        && marker.equals(m.getNotes()));
        if (alreadyRecorded) {
            return;
        }

        // Safely release any stale storage location before re-entering warehouse pending reinspection
        if (item.getLocationId() != null) {
            WarehouseStorageLocation staleLoc = locationRepository.findByIdForUpdate(item.getLocationId()).orElse(null);
            if (staleLoc != null) {
                staleLoc.setCurrentOccupancy(Math.max(0, staleLoc.getCurrentOccupancy() - 1));
                if (staleLoc.getStatus() == WarehouseEnums.StorageLocationStatus.OCCUPIED
                        && staleLoc.getCurrentOccupancy() < staleLoc.getCapacity()) {
                    staleLoc.setStatus(WarehouseEnums.StorageLocationStatus.AVAILABLE);
                }
                locationRepository.save(staleLoc);
            }
            item.setLocationId(null);
            item.setZoneId(null);
        }

        item.setCustodyStatus(WarehouseEnums.PhysicalCustodyStatus.RETURNED);
        item.setInspectionStatus(WarehouseEnums.InspectionStatus.REINSPECTION_REQUIRED);
        item.setPhysicalQuantity(Math.max(1, item.getExpectedQuantity()));
        item.setResponsibleStaffId(staffUserId);
        item.setLastVerifiedAt(Instant.now());
        inventoryItemRepository.save(item);

        WarehouseInventoryMovement move = new WarehouseInventoryMovement();
        move.setInventoryItemId(item.getId());
        move.setMovementType(WarehouseEnums.InventoryMovementType.BUYER_RETURN_INTAKE);
        move.setQuantity(item.getPhysicalQuantity());
        move.setReason("Tiếp nhận hàng hoàn trả từ người mua cho đơn " + order.getId());
        move.setPerformedBy(staffUserId);
        move.setNotes(marker);
        movementRepository.save(move);

        auditEventRepository.save(WarehouseAuditEvent.of(
                item.getWarehouseId(), item.getId(), staffUserId, "OPERATIONS",
                "BUYER_RETURN_INTAKE",
                "Tiếp nhận hàng hoàn trả từ người mua (Đơn " + order.getId() + ") — yêu cầu tái kiểm định",
                "returnRequestId=" + returnRequest.getId()
        ));
    }

    @Override
    @Transactional(readOnly = true)
    public void validatePremiumOrderReadyForShipping(Order order) {
        if (order == null || order.getOrderType() != OrderType.PREMIUM_AUCTION) return;
        WarehouseInventoryItem item = resolveInventoryItemForOrder(order).orElse(null);
        if (item == null) return;

        if (item.getInspectionStatus() == WarehouseEnums.InspectionStatus.QUARANTINED
                || item.getInspectionStatus() == WarehouseEnums.InspectionStatus.DISCREPANCY_DETECTED
                || item.getInspectionStatus() == WarehouseEnums.InspectionStatus.REINSPECTION_REQUIRED) {
            throw new BusinessException(
                    ErrorCode.CONFLICT,
                    "Không thể tạo vận đơn xuất kho cho hiện vật đang bị cách ly hoặc có sai lệch (" + localizeInspection(item.getInspectionStatus()) + ")."
            );
        }
        if (isTerminalOutboundCustody(item.getCustodyStatus())) {
            throw new BusinessException(
                    ErrorCode.CONFLICT,
                    "Hiện vật ký gửi này đã rời khỏi kho trước đó, không thể tạo thêm vận đơn xuất kho."
            );
        }
    }

    // ==================== MATRIX & INVENTORY QUERIES ====================

    @Override
    @Transactional(readOnly = true)
    public WarehouseMatrixDTO getWarehouseMatrix(String warehouseId, String categoryId, String search) {
        Warehouse warehouse = (warehouseId != null && !warehouseId.isBlank())
                ? warehouseRepository.findById(warehouseId)
                    .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy kho hàng."))
                : warehouseRepository.findAllByOrderByCodeAsc().stream().findFirst()
                    .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Chưa có kho hàng nào được cấu hình."));

        List<WarehouseZone> zones = zoneRepository.findByWarehouseIdOrderByCodeAsc(warehouse.getId());
        List<WarehouseStorageLocation> locations = locationRepository.findByWarehouseIdOrderByLocationCodeAsc(warehouse.getId());
        List<WarehouseInventoryItem> warehouseItems = inventoryItemRepository.findByWarehouseIdOrderByUpdatedAtDesc(warehouse.getId());

        EnrichmentContext ctx = buildEnrichmentContext(warehouseItems, List.of(warehouse), zones, locations);

        String searchLower = (search != null && !search.isBlank()) ? search.trim().toLowerCase(Locale.ROOT) : null;
        Map<String, List<InventoryItemSummaryDTO>> itemsByLocation = new HashMap<>();
        for (WarehouseInventoryItem item : warehouseItems) {
            if (item.getLocationId() == null) continue;
            InventoryItemSummaryDTO summary = toItemSummary(item, ctx);
            if (categoryId != null && !categoryId.isBlank() && !categoryId.equals(item.getCategoryId())) continue;
            if (searchLower != null && !matchesSearch(summary, searchLower)) continue;
            itemsByLocation.computeIfAbsent(item.getLocationId(), k -> new ArrayList<>()).add(summary);
        }

        Map<String, List<WarehouseStorageLocation>> locsByZone = locations.stream()
                .collect(Collectors.groupingBy(WarehouseStorageLocation::getZoneId));

        List<WarehouseZoneDTO> zoneDtos = new ArrayList<>();
        for (WarehouseZone z : zones) {
            if (categoryId != null && !categoryId.isBlank()
                    && !z.getAllowedCategoryIds().isEmpty()
                    && !z.getAllowedCategoryIds().contains(categoryId)) {
                continue;
            }
            List<WarehouseStorageLocation> zLocs = locsByZone.getOrDefault(z.getId(), List.of());
            List<StorageLocationDTO> locDtos = zLocs.stream()
                    .map(l -> new StorageLocationDTO(
                            l.getId(), l.getWarehouseId(), l.getZoneId(), z.getCode(), z.getName(),
                            l.getLocationCode(), l.getRackCode(), l.getShelfCode(), l.getCellCode(),
                            l.getLocationType(), l.getCapacity(), l.getCurrentOccupancy(),
                            l.getRemainingCapacity(), l.getStatus(), l.getLastVerifiedAt(), l.getNotes(),
                            itemsByLocation.getOrDefault(l.getId(), List.of())
                    ))
                    .filter(l -> searchLower == null
                            || l.locationCode().toLowerCase(Locale.ROOT).contains(searchLower)
                            || !l.items().isEmpty())
                    .toList();

            List<String> catNames = z.getAllowedCategoryIds().stream()
                    .map(cid -> ctx.categories.getOrDefault(cid, cid))
                    .sorted().toList();
            long zCap = zLocs.stream()
                    .filter(l -> l.getStatus() != WarehouseEnums.StorageLocationStatus.UNAVAILABLE)
                    .mapToLong(WarehouseStorageLocation::getCapacity).sum();
            long zOcc = zLocs.stream().mapToLong(WarehouseStorageLocation::getCurrentOccupancy).sum();
            long zAvail = zLocs.stream()
                    .filter(l -> l.getStatus() == WarehouseEnums.StorageLocationStatus.AVAILABLE && l.getCurrentOccupancy() < l.getCapacity())
                    .count();

            zoneDtos.add(new WarehouseZoneDTO(
                    z.getId(), z.getWarehouseId(), z.getCode(), z.getName(),
                    z.getStorageType(), z.getMaxCapacity(), z.isActive(), z.getDescription(),
                    z.getAllowedCategoryIds(), catNames, zCap, zOcc, zAvail, locDtos
            ));
        }

        long totalCap = locations.stream()
                .filter(l -> l.getStatus() != WarehouseEnums.StorageLocationStatus.UNAVAILABLE)
                .mapToLong(WarehouseStorageLocation::getCapacity).sum();
        long totalOcc = locations.stream().mapToLong(WarehouseStorageLocation::getCurrentOccupancy).sum();
        double utilPct = totalCap == 0 ? 0.0 : Math.round((totalOcc * 1000.0) / totalCap) / 10.0;

        long awaitingInbound = getEligibleInboundQueue().stream().filter(q -> !q.hasReceipt()).count();
        long receivedPendingPutaway = warehouseItems.stream().filter(i -> i.getCustodyStatus() == WarehouseEnums.PhysicalCustodyStatus.RECEIVED).count();
        long stored = warehouseItems.stream().filter(i -> i.getCustodyStatus() == WarehouseEnums.PhysicalCustodyStatus.STORED).count();
        long inMove = warehouseItems.stream().filter(i -> i.getCustodyStatus() == WarehouseEnums.PhysicalCustodyStatus.IN_MOVEMENT).count();
        long outPrep = warehouseItems.stream().filter(i -> i.getCustodyStatus() == WarehouseEnums.PhysicalCustodyStatus.OUTBOUND_PREP).count();
        long released = warehouseItems.stream().filter(i -> i.getCustodyStatus() == WarehouseEnums.PhysicalCustodyStatus.RELEASED).count();
        long returned = warehouseItems.stream().filter(i -> i.getCustodyStatus() == WarehouseEnums.PhysicalCustodyStatus.RETURNED).count();
        long quarantined = warehouseItems.stream().filter(i -> i.getInspectionStatus() == WarehouseEnums.InspectionStatus.QUARANTINED).count();
        long attention = warehouseItems.stream().filter(i ->
                i.getInspectionStatus() == WarehouseEnums.InspectionStatus.QUARANTINED
                        || i.getInspectionStatus() == WarehouseEnums.InspectionStatus.DISCREPANCY_DETECTED
                        || i.getInspectionStatus() == WarehouseEnums.InspectionStatus.REINSPECTION_REQUIRED
        ).count();

        long unavailCount = locations.stream()
                .filter(l -> l.getStatus() == WarehouseEnums.StorageLocationStatus.UNAVAILABLE)
                .count();
        WarehouseSummaryDTO whSummary = new WarehouseSummaryDTO(
                warehouse.getId(), warehouse.getCode(), warehouse.getName(), warehouse.getDescription(),
                warehouse.getSyntheticRegionLabel(), warehouse.getStatus(),
                zones.size(), locations.size(), totalCap, totalOcc,
                receivedPendingPutaway + stored + inMove + outPrep + returned,
                warehouse.getCreatedAt(), warehouse.getUpdatedAt(), unavailCount
        );

        WarehouseKpiDTO kpis = new WarehouseKpiDTO(
                awaitingInbound, receivedPendingPutaway, stored, inMove, outPrep, released, returned,
                attention, quarantined, totalCap, totalOcc, utilPct
        );

        return new WarehouseMatrixDTO(whSummary, kpis, zoneDtos);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponseDTO<InventoryItemSummaryDTO> searchInventory(
            String warehouseId,
            String zoneId,
            String categoryId,
            WarehouseEnums.PhysicalCustodyStatus custodyStatus,
            WarehouseEnums.InspectionStatus inspectionStatus,
            String auctionStatus,
            String search,
            int page,
            int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        String whFilter = blankToNull(warehouseId);
        String zFilter = blankToNull(zoneId);
        String cFilter = blankToNull(categoryId);
        String aFilter = blankToNull(auctionStatus);
        String sFilter = blankToNull(search);

        // If auctionStatus or search requires enrichment filtering, fetch bounded window and filter cleanly
        if (aFilter != null || sFilter != null) {
            Page<WarehouseInventoryItem> raw = inventoryItemRepository.searchItems(
                    whFilter, zFilter, cFilter, custodyStatus, inspectionStatus, PageRequest.of(0, 500));
            EnrichmentContext ctx = buildEnrichmentContext(raw.getContent(), null, null, null);
            String sLower = sFilter != null ? sFilter.toLowerCase(Locale.ROOT) : null;
            List<InventoryItemSummaryDTO> filtered = raw.getContent().stream()
                    .map(i -> toItemSummary(i, ctx))
                    .filter(dto -> aFilter == null || aFilter.equalsIgnoreCase(dto.auctionStatus()))
                    .filter(dto -> sLower == null || matchesSearch(dto, sLower))
                    .toList();
            int from = Math.min(safePage * safeSize, filtered.size());
            int to = Math.min(from + safeSize, filtered.size());
            int totalPages = (int) Math.ceil(filtered.size() / (double) safeSize);
            return new PageResponseDTO<>(filtered.subList(from, to), safePage, safeSize, filtered.size(), totalPages);
        }

        Page<WarehouseInventoryItem> paged = inventoryItemRepository.searchItems(
                whFilter, zFilter, cFilter, custodyStatus, inspectionStatus, PageRequest.of(safePage, safeSize));
        EnrichmentContext ctx = buildEnrichmentContext(paged.getContent(), null, null, null);
        List<InventoryItemSummaryDTO> content = paged.getContent().stream()
                .map(i -> toItemSummary(i, ctx))
                .toList();
        return new PageResponseDTO<>(content, safePage, safeSize, paged.getTotalElements(), paged.getTotalPages());
    }

    @Override
    @Transactional(readOnly = true)
    public InventoryItemDetailDTO getInventoryItemDetail(String inventoryItemId) {
        WarehouseInventoryItem item = inventoryItemRepository.findById(inventoryItemId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy vật phẩm trong kho."));
        return buildItemDetail(item);
    }

    // ==================== INBOUND RECEIVING ====================

    @Override
    @Transactional(readOnly = true)
    public List<EligibleInboundItemDTO> getEligibleInboundQueue() {
        List<ConsignmentRequest> all = consignmentRequestRepository.findAll();
        List<ConsignmentRequest> premiumEligible = all.stream()
                .filter(cr -> cr.getServiceType() == ConsignmentServiceType.PREMIUM)
                .filter(cr -> cr.getStatus() == ConsignmentStatus.FEE_PAID && "PAID".equals(cr.getFeePolicyStatus()))
                .filter(cr -> cr.getInboundTrackingNumber() != null && !cr.getInboundTrackingNumber().isBlank())
                .sorted(Comparator.comparing(ConsignmentRequest::getUpdatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
        if (premiumEligible.isEmpty()) return List.of();

        List<String> crIds = premiumEligible.stream().map(ConsignmentRequest::getId).toList();
        Map<String, WarehouseReceipt> receiptMap = warehouseReceiptRepository.findByConsignmentRequestIdIn(crIds).stream()
                .collect(Collectors.toMap(WarehouseReceipt::getConsignmentRequestId, Function.identity(), (a, b) -> a));
        Map<String, WarehouseInventoryItem> itemMap = inventoryItemRepository.findByConsignmentRequestIdIn(crIds).stream()
                .collect(Collectors.toMap(WarehouseInventoryItem::getConsignmentRequestId, Function.identity(), (a, b) -> a));
        Map<String, Product> productMap = productRepository.findAllById(
                        premiumEligible.stream().map(ConsignmentRequest::getProductId).collect(Collectors.toSet()))
                .stream().collect(Collectors.toMap(Product::getId, Function.identity()));
        Map<String, String> catMap = categoryRepository.findAll().stream()
                .collect(Collectors.toMap(Category::getId, Category::getName));
        Map<String, String> userMap = userRepository.findAllById(
                        premiumEligible.stream().map(ConsignmentRequest::getSellerId).collect(Collectors.toSet()))
                .stream().collect(Collectors.toMap(User::getId, u -> displayName(u)));

        List<EligibleInboundItemDTO> result = new ArrayList<>();
        for (ConsignmentRequest cr : premiumEligible) {
            Product p = productMap.get(cr.getProductId());
            WarehouseReceipt rec = receiptMap.get(cr.getId());
            WarehouseInventoryItem inv = itemMap.get(cr.getId());
            result.add(new EligibleInboundItemDTO(
                    cr.getId(),
                    cr.getProductId(),
                    p != null ? p.getName() : cr.getProductId(),
                    p != null ? p.getImageUrl() : null,
                    p != null ? p.getCategoryId() : null,
                    p != null ? catMap.getOrDefault(p.getCategoryId(), p.getCategoryId()) : null,
                    cr.getSellerId(),
                    userMap.getOrDefault(cr.getSellerId(), cr.getSellerId()),
                    cr.getStatus().name(),
                    cr.getFeePolicyStatus(),
                    cr.getInboundTrackingNumber(),
                    cr.getInboundCarrier(),
                    rec != null,
                    rec != null ? rec.getReceiptStatus().name() : null,
                    inv != null ? inv.getId() : null,
                    cr.getUpdatedAt()
            ));
        }
        return result;
    }

    @Override
    @Transactional
    public InventoryItemDetailDTO receiveInboundConsignment(String staffUserId, String consignmentRequestId, WarehouseInboundReceiveRequest req) {
        requireOperationsStaff(staffUserId);

        // Validate evidence upfront before creating receipt
        List<WarehouseEvidenceValidator.ValidatedEvidence> validatedEv = new ArrayList<>();
        if (req.evidence() != null) {
            for (EvidencePayload ep : req.evidence()) {
                validatedEv.add(evidenceValidator.validate(ep.fileUrl()));
            }
        }

        // Delegate canonical receipt creation to ConsignmentService (enforces PREMIUM, FEE_PAID, tracking, no duplicate)
        WarehouseReceiptCreateRequest legacyReq = new WarehouseReceiptCreateRequest();
        legacyReq.setConditionGrade(req.conditionGrade().trim());
        legacyReq.setConditionNotes(req.conditionNotes().trim());
        legacyReq.setAccessoriesNotes(req.accessoriesNotes() != null ? req.accessoriesNotes().trim() : null);
        legacyReq.setQuantity(req.receivedQuantity());
        legacyReq.setSerialNumber(req.serialNumber() != null ? req.serialNumber().trim() : null);
        legacyReq.setHasDiscrepancy(req.hasDiscrepancy());
        legacyReq.setDiscrepancyNotes(req.discrepancyNotes() != null ? req.discrepancyNotes().trim() : null);
        if (!validatedEv.isEmpty()) {
            legacyReq.setPhotoEvidenceUrls(validatedEv.get(0).normalizedUrl());
        }

        consignmentService.createWarehouseReceipt(staffUserId, consignmentRequestId, legacyReq);

        WarehouseInventoryItem item = inventoryItemRepository.findByConsignmentRequestId(consignmentRequestId)
                .orElseThrow(() -> new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "Không thể đồng bộ bản ghi tồn kho sau khi lập biên bản."));

        // Save all structured evidence items (if more than the first or with custom captions/types)
        if (req.evidence() != null && !req.evidence().isEmpty()) {
            List<WarehouseEvidence> existingEv = evidenceRepository.findByInventoryItemIdOrderByUploadedAtDesc(item.getId());
            Set<String> existingUrls = existingEv.stream().map(WarehouseEvidence::getFileUrl).collect(Collectors.toSet());
            for (int i = 0; i < req.evidence().size(); i++) {
                EvidencePayload ep = req.evidence().get(i);
                WarehouseEvidenceValidator.ValidatedEvidence ve = validatedEv.get(i);
                if (existingUrls.contains(ve.normalizedUrl())) continue;
                WarehouseEvidence ev = new WarehouseEvidence();
                ev.setInventoryItemId(item.getId());
                ev.setEvidenceType(ep.evidenceType());
                ev.setFileUrl(ve.normalizedUrl());
                ev.setMimeType(ve.mimeType());
                ev.setFileSizeBytes(ve.fileSizeBytes());
                ev.setCaption(ep.caption());
                ev.setSellerVisible(ep.sellerVisible() == null || ep.sellerVisible());
                ev.setUploadedBy(staffUserId);
                evidenceRepository.save(ev);
            }
        }

        // Optional immediate putaway into target storage cell
        if (req.targetLocationId() != null && !req.targetLocationId().isBlank()) {
            allocateLocation(staffUserId, item.getId(), new LocationAllocateRequest(req.targetLocationId(), "Xếp vị trí ngay khi tiếp nhận"));
        }

        return getInventoryItemDetail(item.getId());
    }

    // ==================== INSPECTION & EVIDENCE ====================

    @Override
    @Transactional
    public InventoryItemDetailDTO recordInspection(String staffUserId, String inventoryItemId, WarehouseInspectionRequest req) {
        requireOperationsStaff(staffUserId);

        WarehouseInventoryItem item = inventoryItemRepository.findByIdForUpdate(inventoryItemId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy vật phẩm trong kho."));

        if (isTerminalOutboundCustody(item.getCustodyStatus())) {
            throw new BusinessException(ErrorCode.CONFLICT, "Không thể kiểm định hiện vật đã xuất kho hoặc đã trả người bán.");
        }

        if ((req.outcome() == WarehouseEnums.InspectionOutcome.DISCREPANCY_DETECTED
                || req.outcome() == WarehouseEnums.InspectionOutcome.QUARANTINED)
                && (req.discrepancySummary() == null || req.discrepancySummary().isBlank())) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Bắt buộc mô tả chi tiết sai lệch hoặc lý do cách ly.");
        }

        List<WarehouseEvidenceValidator.ValidatedEvidence> validatedEv = new ArrayList<>();
        if (req.evidence() != null) {
            for (EvidencePayload ep : req.evidence()) {
                validatedEv.add(evidenceValidator.validate(ep.fileUrl()));
            }
        }

        WarehouseInspection inspection = new WarehouseInspection();
        inspection.setInventoryItemId(item.getId());
        inspection.setInspectionType(req.inspectionType());
        inspection.setInspectorId(staffUserId);
        inspection.setConditionGrade(req.conditionGrade().trim());
        inspection.setPackagingCondition(req.packagingCondition() != null ? req.packagingCondition().trim() : null);
        inspection.setAccessoriesVerified(req.accessoriesVerified());
        inspection.setObservations(req.observations().trim());
        inspection.setDiscrepancySummary(req.discrepancySummary() != null ? req.discrepancySummary().trim() : null);
        inspection.setOutcome(req.outcome());
        WarehouseInspection savedInspection = inspectionRepository.save(inspection);

        if (req.evidence() != null) {
            for (int i = 0; i < req.evidence().size(); i++) {
                EvidencePayload ep = req.evidence().get(i);
                WarehouseEvidenceValidator.ValidatedEvidence ve = validatedEv.get(i);
                WarehouseEvidence ev = new WarehouseEvidence();
                ev.setInventoryItemId(item.getId());
                ev.setInspectionId(savedInspection.getId());
                ev.setEvidenceType(ep.evidenceType());
                ev.setFileUrl(ve.normalizedUrl());
                ev.setMimeType(ve.mimeType());
                ev.setFileSizeBytes(ve.fileSizeBytes());
                ev.setCaption(ep.caption());
                ev.setSellerVisible(ep.sellerVisible() == null || ep.sellerVisible());
                ev.setUploadedBy(staffUserId);
                evidenceRepository.save(ev);
            }
        }

        item.setConditionGrade(req.conditionGrade().trim());
        item.setConditionNotes(req.observations().trim());
        item.setLastVerifiedAt(Instant.now());
        item.setResponsibleStaffId(staffUserId);

        switch (req.outcome()) {
            case PASSED -> {
                // Only clear to INSPECTED if NO unresolved reconciliation discrepancies remain!
                WarehouseEnums.InspectionStatus remainingBlock = highestRemainingReconciliationBlock(item.getId(), null);
                if (remainingBlock != null) {
                    item.setInspectionStatus(remainingBlock);
                } else {
                    item.setInspectionStatus(WarehouseEnums.InspectionStatus.INSPECTED);
                    // If receipt was ON_HOLD and reinspection passed with zero open discrepancies, resolve receipt hold
                    warehouseReceiptRepository.findByConsignmentRequestId(item.getConsignmentRequestId()).ifPresent(r -> {
                        if (r.getReceiptStatus() == WarehouseReceiptStatus.ON_HOLD) {
                            r.setReceiptStatus(WarehouseReceiptStatus.COMPLETED);
                            r.setDiscrepancyNotes(null);
                            warehouseReceiptRepository.save(r);
                            consignmentRequestRepository.findById(item.getConsignmentRequestId()).ifPresent(cr -> {
                                cr.setPhysicalCustody(true);
                                consignmentRequestRepository.save(cr);
                            });
                        }
                    });
                }
            }
            case REINSPECTION_REQUIRED -> item.setInspectionStatus(WarehouseEnums.InspectionStatus.REINSPECTION_REQUIRED);
            case DISCREPANCY_DETECTED -> item.setInspectionStatus(WarehouseEnums.InspectionStatus.DISCREPANCY_DETECTED);
            case QUARANTINED -> item.setInspectionStatus(WarehouseEnums.InspectionStatus.QUARANTINED);
        }
        inventoryItemRepository.save(item);

        auditEventRepository.save(WarehouseAuditEvent.of(
                item.getWarehouseId(), item.getId(), staffUserId, "OPERATIONS",
                "INSPECTION_RECORDED",
                "Ghi nhận " + localizeInspectionType(req.inspectionType()) + " — Kết quả: " + localizeInspectionOutcome(req.outcome()),
                req.discrepancySummary() != null ? req.discrepancySummary() : req.observations()
        ));

        return buildItemDetail(item);
    }

    @Override
    @Transactional
    public EvidenceDTO addEvidence(String staffUserId, String inventoryItemId, EvidencePayload req) {
        requireOperationsStaff(staffUserId);
        WarehouseInventoryItem item = inventoryItemRepository.findById(inventoryItemId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy vật phẩm trong kho."));

        WarehouseEvidenceValidator.ValidatedEvidence ve = evidenceValidator.validate(req.fileUrl());
        WarehouseEvidence ev = new WarehouseEvidence();
        ev.setInventoryItemId(item.getId());
        ev.setEvidenceType(req.evidenceType());
        ev.setFileUrl(ve.normalizedUrl());
        ev.setMimeType(ve.mimeType());
        ev.setFileSizeBytes(ve.fileSizeBytes());
        ev.setCaption(req.caption() != null ? req.caption().trim() : null);
        ev.setSellerVisible(req.sellerVisible() == null || req.sellerVisible());
        ev.setUploadedBy(staffUserId);
        WarehouseEvidence saved = evidenceRepository.save(ev);

        auditEventRepository.save(WarehouseAuditEvent.of(
                item.getWarehouseId(), item.getId(), staffUserId, "OPERATIONS",
                "EVIDENCE_UPLOADED",
                "Tải lên ảnh bằng chứng (" + localizeEvidenceType(saved.getEvidenceType()) + ")",
                saved.getCaption()
        ));

        return toEvidenceDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public EvidenceDTO getEvidenceById(String inventoryItemId, String evidenceId) {
        WarehouseEvidence ev = evidenceRepository.findById(evidenceId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy ảnh bằng chứng kho."));
        if (!ev.getInventoryItemId().equals(inventoryItemId)) {
            throw new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Ảnh bằng chứng không thuộc vật phẩm kho này.");
        }
        return toEvidenceDto(ev);
    }

    @Override
    @Transactional
    public EvidenceDTO updateEvidenceVisibility(String staffUserId, String inventoryItemId, String evidenceId, boolean sellerVisible) {
        requireOperationsStaff(staffUserId);
        WarehouseInventoryItem item = inventoryItemRepository.findById(inventoryItemId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy vật phẩm trong kho."));
        WarehouseEvidence ev = evidenceRepository.findById(evidenceId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy ảnh bằng chứng kho."));
        if (!ev.getInventoryItemId().equals(inventoryItemId)) {
            throw new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Ảnh bằng chứng không thuộc vật phẩm kho này.");
        }
        ev.setSellerVisible(sellerVisible);
        WarehouseEvidence saved = evidenceRepository.save(ev);

        auditEventRepository.save(WarehouseAuditEvent.of(
                item.getWarehouseId(), item.getId(), staffUserId, "OPERATIONS",
                "EVIDENCE_VISIBILITY_UPDATED",
                "Cập nhật quyền chia sẻ ảnh bằng chứng: " + (sellerVisible ? "Cho phép Người bán xem" : "Chỉ lưu hành nội bộ"),
                "evidenceId=" + saved.getId()
        ));

        return toEvidenceDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<OccupancyMismatchDTO> verifyOccupancyInvariants() {
        List<WarehouseEnums.PhysicalCustodyStatus> activeStatuses = List.of(
                WarehouseEnums.PhysicalCustodyStatus.RECEIVED,
                WarehouseEnums.PhysicalCustodyStatus.STORED,
                WarehouseEnums.PhysicalCustodyStatus.IN_MOVEMENT,
                WarehouseEnums.PhysicalCustodyStatus.OUTBOUND_PREP,
                WarehouseEnums.PhysicalCustodyStatus.RETURNED
        );
        List<OccupancyMismatchDTO> mismatches = new ArrayList<>();
        for (WarehouseStorageLocation loc : locationRepository.findAll()) {
            long actual = inventoryItemRepository.countByLocationIdAndCustodyStatusIn(loc.getId(), activeStatuses);
            if (loc.getCurrentOccupancy() != actual || loc.getCurrentOccupancy() < 0 || loc.getCurrentOccupancy() > loc.getCapacity()) {
                mismatches.add(new OccupancyMismatchDTO(loc.getId(), loc.getLocationCode(), loc.getCurrentOccupancy(), actual));
            }
        }
        return mismatches;
    }

    // ==================== LOCATION ALLOCATION & INTERNAL MOVEMENT ====================

    @Override
    @Transactional(readOnly = true)
    public List<StorageLocationDTO> getSuggestedLocationsForItem(String inventoryItemId, String warehouseId) {
        WarehouseInventoryItem item = inventoryItemRepository.findById(inventoryItemId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy vật phẩm trong kho."));
        String targetWhId = (warehouseId != null && !warehouseId.isBlank())
                ? warehouseId
                : (item.getWarehouseId() != null ? item.getWarehouseId()
                : warehouseRepository.findByStatusOrderByCodeAsc(WarehouseEnums.WarehouseStatus.ACTIVE)
                        .stream().findFirst().map(Warehouse::getId).orElse(null));
        if (targetWhId == null) return List.of();

        List<WarehouseZone> zones = zoneRepository.findByWarehouseIdOrderByCodeAsc(targetWhId);
        Map<String, WarehouseZone> zoneMap = zones.stream().collect(Collectors.toMap(WarehouseZone::getId, Function.identity()));
        List<WarehouseStorageLocation> locations = locationRepository.findByWarehouseIdOrderByLocationCodeAsc(targetWhId);

        boolean needsQuarantine = item.getInspectionStatus() == WarehouseEnums.InspectionStatus.QUARANTINED
                || item.getInspectionStatus() == WarehouseEnums.InspectionStatus.DISCREPANCY_DETECTED;

        return locations.stream()
                .filter(l -> l.getStatus() == WarehouseEnums.StorageLocationStatus.AVAILABLE || l.getStatus() == WarehouseEnums.StorageLocationStatus.RESERVED)
                .filter(l -> l.getCurrentOccupancy() < l.getCapacity())
                .filter(l -> {
                    WarehouseZone z = zoneMap.get(l.getZoneId());
                    if (z == null || !z.isActive()) return false;
                    if (isStagingOnlyZone(z.getStorageType())) return false;
                    if (z.getStorageType() == WarehouseEnums.StorageType.QUARANTINE_AREA) {
                        return needsQuarantine;
                    }
                    return z.getAllowedCategoryIds().isEmpty() || z.getAllowedCategoryIds().contains(item.getCategoryId());
                })
                .map(l -> {
                    WarehouseZone z = zoneMap.get(l.getZoneId());
                    return new StorageLocationDTO(
                            l.getId(), l.getWarehouseId(), l.getZoneId(), z.getCode(), z.getName(),
                            l.getLocationCode(), l.getRackCode(), l.getShelfCode(), l.getCellCode(),
                            l.getLocationType(), l.getCapacity(), l.getCurrentOccupancy(),
                            l.getRemainingCapacity(), l.getStatus(), l.getLastVerifiedAt(), l.getNotes(), List.of()
                    );
                })
                .toList();
    }

    @Override
    @Transactional
    public InventoryItemDetailDTO allocateLocation(String staffUserId, String inventoryItemId, LocationAllocateRequest req) {
        requireOperationsStaff(staffUserId);

        WarehouseInventoryItem item = inventoryItemRepository.findByIdForUpdate(inventoryItemId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy vật phẩm trong kho."));

        if (isTerminalOutboundCustody(item.getCustodyStatus())
                || item.getCustodyStatus() == WarehouseEnums.PhysicalCustodyStatus.AWAITING_INBOUND) {
            throw new BusinessException(ErrorCode.CONFLICT, "Trạng thái lưu ký hiện tại (" + localizeCustody(item.getCustodyStatus()) + ") không cho phép xếp vị trí.");
        }
        if (item.getLocationId() != null) {
            throw new BusinessException(ErrorCode.CONFLICT, "Vật phẩm đã có vị trí lưu trữ. Vui lòng sử dụng chức năng điều chuyển nội bộ.");
        }

        WarehouseStorageLocation targetLoc = locationRepository.findByIdForUpdate(req.locationId())
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy ô lưu trữ đích."));

        WarehouseZone targetZone = validateTargetLocationForItem(item, targetLoc, false);

        targetLoc.setCurrentOccupancy(targetLoc.getCurrentOccupancy() + 1);
        if (targetLoc.getCurrentOccupancy() >= targetLoc.getCapacity()) {
            targetLoc.setStatus(WarehouseEnums.StorageLocationStatus.OCCUPIED);
        }
        targetLoc.setLastVerifiedAt(Instant.now());
        locationRepository.save(targetLoc);

        item.setWarehouseId(targetLoc.getWarehouseId());
        item.setZoneId(targetLoc.getZoneId());
        item.setLocationId(targetLoc.getId());
        item.setCustodyStatus(WarehouseEnums.PhysicalCustodyStatus.STORED);
        item.setStoredAt(Instant.now());
        item.setLastVerifiedAt(Instant.now());
        item.setResponsibleStaffId(staffUserId);
        if (targetZone.getStorageType() == WarehouseEnums.StorageType.QUARANTINE_AREA) {
            item.setInspectionStatus(WarehouseEnums.InspectionStatus.QUARANTINED);
        }
        inventoryItemRepository.save(item);

        WarehouseInventoryMovement move = new WarehouseInventoryMovement();
        move.setInventoryItemId(item.getId());
        move.setFromLocationId(null);
        move.setToLocationId(targetLoc.getId());
        move.setMovementType(targetZone.getStorageType() == WarehouseEnums.StorageType.QUARANTINE_AREA
                ? WarehouseEnums.InventoryMovementType.QUARANTINE_MOVE
                : WarehouseEnums.InventoryMovementType.INBOUND_PUTAWAY);
        move.setQuantity(Math.max(1, item.getPhysicalQuantity()));
        move.setReason("Xếp hiện vật vào ô lưu trữ " + targetLoc.getLocationCode());
        move.setPerformedBy(staffUserId);
        move.setNotes(req.notes());
        movementRepository.save(move);

        auditEventRepository.save(WarehouseAuditEvent.of(
                targetLoc.getWarehouseId(), item.getId(), staffUserId, "OPERATIONS",
                "LOCATION_ALLOCATED",
                "Xếp hiện vật vào ô " + targetLoc.getLocationCode(),
                req.notes()
        ));

        return buildItemDetail(item);
    }

    @Override
    @Transactional
    public InventoryItemDetailDTO moveInventoryItem(String staffUserId, String inventoryItemId, InventoryMoveRequest req) {
        requireOperationsStaff(staffUserId);

        WarehouseInventoryItem item = inventoryItemRepository.findByIdForUpdate(inventoryItemId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy vật phẩm trong kho."));

        if (isTerminalOutboundCustody(item.getCustodyStatus())
                || item.getCustodyStatus() == WarehouseEnums.PhysicalCustodyStatus.AWAITING_INBOUND) {
            throw new BusinessException(ErrorCode.CONFLICT, "Không thể điều chuyển hiện vật đang ở trạng thái " + localizeCustody(item.getCustodyStatus()) + ".");
        }
        if (item.getLocationId() == null) {
            throw new BusinessException(ErrorCode.CONFLICT, "Vật phẩm chưa được xếp vào ô lưu trữ. Vui lòng thực hiện xếp vị trí trước.");
        }
        if (item.getLocationId().equals(req.toLocationId())) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Ô đích trùng với ô lưu trữ hiện tại.");
        }

        // Lock source and destination locations in deterministic sorted ID order to prevent deadlocks
        String fromId = item.getLocationId();
        String toId = req.toLocationId();
        WarehouseStorageLocation fromLoc;
        WarehouseStorageLocation toLoc;
        if (fromId.compareTo(toId) < 0) {
            fromLoc = locationRepository.findByIdForUpdate(fromId)
                    .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy ô nguồn."));
            toLoc = locationRepository.findByIdForUpdate(toId)
                    .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy ô đích."));
        } else {
            toLoc = locationRepository.findByIdForUpdate(toId)
                    .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy ô đích."));
            fromLoc = locationRepository.findByIdForUpdate(fromId)
                    .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy ô nguồn."));
        }

        // Inter-warehouse transfer is BLOCKED until an approved policy exists
        if (!fromLoc.getWarehouseId().equals(toLoc.getWarehouseId())) {
            throw new BusinessException(
                    ErrorCode.CONFLICT,
                    "BLOCKED_BY_UNAPPROVED_POLICY: Chuyển kho liên cơ sở (Inter-warehouse transfer) chưa được phê duyệt chính sách vận hành."
            );
        }

        boolean isQuarantineMove = req.movementType() == WarehouseEnums.InventoryMovementType.QUARANTINE_MOVE;
        WarehouseZone toZone = validateTargetLocationForItem(item, toLoc, isQuarantineMove);

        // Free source cell safely (never negative occupancy)
        fromLoc.setCurrentOccupancy(Math.max(0, fromLoc.getCurrentOccupancy() - 1));
        if (fromLoc.getStatus() == WarehouseEnums.StorageLocationStatus.OCCUPIED
                && fromLoc.getCurrentOccupancy() < fromLoc.getCapacity()) {
            fromLoc.setStatus(WarehouseEnums.StorageLocationStatus.AVAILABLE);
        }
        locationRepository.save(fromLoc);

        // Occupy destination cell
        toLoc.setCurrentOccupancy(toLoc.getCurrentOccupancy() + 1);
        if (toLoc.getCurrentOccupancy() >= toLoc.getCapacity()) {
            toLoc.setStatus(WarehouseEnums.StorageLocationStatus.OCCUPIED);
        }
        toLoc.setLastVerifiedAt(Instant.now());
        locationRepository.save(toLoc);

        item.setZoneId(toLoc.getZoneId());
        item.setLocationId(toLoc.getId());
        item.setCustodyStatus(WarehouseEnums.PhysicalCustodyStatus.STORED);
        item.setLastVerifiedAt(Instant.now());
        item.setResponsibleStaffId(staffUserId);
        if (toZone.getStorageType() == WarehouseEnums.StorageType.QUARANTINE_AREA || isQuarantineMove) {
            item.setInspectionStatus(WarehouseEnums.InspectionStatus.QUARANTINED);
        }
        inventoryItemRepository.save(item);

        WarehouseEnums.InventoryMovementType resolvedType =
                (toZone.getStorageType() == WarehouseEnums.StorageType.QUARANTINE_AREA || isQuarantineMove)
                        ? WarehouseEnums.InventoryMovementType.QUARANTINE_MOVE
                        : WarehouseEnums.InventoryMovementType.INTERNAL_RELOCATION;

        WarehouseInventoryMovement move = new WarehouseInventoryMovement();
        move.setInventoryItemId(item.getId());
        move.setFromLocationId(fromLoc.getId());
        move.setToLocationId(toLoc.getId());
        move.setMovementType(resolvedType);
        move.setQuantity(Math.max(1, item.getPhysicalQuantity()));
        move.setReason(req.reason().trim());
        move.setPerformedBy(staffUserId);
        move.setNotes(req.notes());
        movementRepository.save(move);

        auditEventRepository.save(WarehouseAuditEvent.of(
                toLoc.getWarehouseId(), item.getId(), staffUserId, "OPERATIONS",
                resolvedType == WarehouseEnums.InventoryMovementType.QUARANTINE_MOVE ? "QUARANTINE_MOVED" : "INTERNAL_RELOCATED",
                "Điều chuyển hiện vật từ " + fromLoc.getLocationCode() + " -> " + toLoc.getLocationCode(),
                req.reason().trim()
        ));

        return buildItemDetail(item);
    }

    @Override
    @Transactional(readOnly = true)
    public InventoryItemDetailDTO requestInterWarehouseTransfer(String staffUserId, String inventoryItemId, InterWarehouseTransferRequest req) {
        requireOperationsStaff(staffUserId);
        if (!inventoryItemRepository.existsById(inventoryItemId)) {
            throw new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy vật phẩm trong kho.");
        }
        throw new BusinessException(
                ErrorCode.CONFLICT,
                "BLOCKED_BY_UNAPPROVED_POLICY: Nghiệp vụ chuyển kho liên cơ sở chưa được thiết lập bởi chính sách chính thức nên bị khóa."
        );
    }

    // ==================== RECONCILIATION ====================

    @Override
    @Transactional
    public ReconciliationDTO createReconciliation(String staffUserId, String inventoryItemId, ReconciliationCreateRequest req) {
        requireOperationsStaff(staffUserId);

        WarehouseInventoryItem item = inventoryItemRepository.findByIdForUpdate(inventoryItemId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy vật phẩm trong kho."));

        if (isTerminalOutboundCustody(item.getCustodyStatus())) {
            throw new BusinessException(ErrorCode.CONFLICT, "Không thể kiểm kê hiện vật đã xuất kho hoặc đã trả người bán.");
        }

        int expected = item.getPhysicalQuantity();
        boolean hasMismatch = req.countedQuantity() != expected
                || !req.locationMatched()
                || req.conditionChanged()
                || req.discrepancyType() != WarehouseEnums.ReconciliationDiscrepancyType.NONE;

        WarehouseEnums.ReconciliationDiscrepancyType resolvedType = req.discrepancyType();
        if (hasMismatch && resolvedType == WarehouseEnums.ReconciliationDiscrepancyType.NONE) {
            if (req.countedQuantity() != expected) resolvedType = WarehouseEnums.ReconciliationDiscrepancyType.QUANTITY_MISMATCH;
            else if (!req.locationMatched()) resolvedType = WarehouseEnums.ReconciliationDiscrepancyType.WRONG_LOCATION;
            else resolvedType = WarehouseEnums.ReconciliationDiscrepancyType.CONDITION_CHANGE;
        }

        WarehouseReconciliation rec = new WarehouseReconciliation();
        rec.setInventoryItemId(item.getId());
        rec.setLocationId(item.getLocationId());
        rec.setExpectedQuantity(expected);
        rec.setCountedQuantity(req.countedQuantity());
        rec.setLocationMatched(req.locationMatched());
        rec.setConditionChanged(req.conditionChanged());
        rec.setDiscrepancyType(resolvedType);
        rec.setStatus(hasMismatch
                ? WarehouseEnums.ReconciliationStatus.DISCREPANCY_OPEN
                : WarehouseEnums.ReconciliationStatus.VERIFIED);
        rec.setNotes(req.notes() != null ? req.notes().trim() : null);
        rec.setVerifiedBy(staffUserId);
        WarehouseReconciliation saved = reconciliationRepository.save(rec);

        Instant now = Instant.now();
        item.setLastVerifiedAt(now);
        if (hasMismatch) {
            item.setInspectionStatus(WarehouseEnums.InspectionStatus.DISCREPANCY_DETECTED);
        }
        inventoryItemRepository.save(item);

        if (item.getLocationId() != null) {
            locationRepository.findById(item.getLocationId()).ifPresent(loc -> {
                loc.setLastVerifiedAt(now);
                locationRepository.save(loc);
            });
        }

        auditEventRepository.save(WarehouseAuditEvent.of(
                item.getWarehouseId(), item.getId(), staffUserId, "OPERATIONS",
                hasMismatch ? "RECONCILIATION_DISCREPANCY" : "RECONCILIATION_VERIFIED",
                hasMismatch
                        ? "Phát hiện sai lệch kiểm kê (" + localizeDiscrepancyType(resolvedType) + "): dự kiến " + expected + ", thực đếm " + req.countedQuantity()
                        : "Kiểm kê khớp tồn kho (SL: " + req.countedQuantity() + ")",
                req.notes()
        ));

        return toReconciliationDto(saved);
    }

    @Override
    @Transactional
    public ReconciliationDTO resolveReconciliation(String staffUserId, String reconciliationId, ReconciliationResolveRequest req) {
        requireOperationsStaff(staffUserId);

        WarehouseReconciliation rec = reconciliationRepository.findById(reconciliationId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy biên bản kiểm kê."));
        if (rec.getStatus() == WarehouseEnums.ReconciliationStatus.VERIFIED
                || rec.getStatus() == WarehouseEnums.ReconciliationStatus.RESOLVED) {
            throw new BusinessException(ErrorCode.CONFLICT, "Biên bản kiểm kê này đã được đóng hoặc xác nhận khớp.");
        }
        if (req.status() == WarehouseEnums.ReconciliationStatus.DISCREPANCY_OPEN) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Vui lòng chọn trạng thái xử lý mới (Đã giải quyết, Chờ tái kiểm định hoặc Đang điều tra).");
        }

        WarehouseInventoryItem item = inventoryItemRepository.findByIdForUpdate(rec.getInventoryItemId())
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy vật phẩm trong kho."));

        rec.setStatus(req.status());
        rec.setResolutionNotes(req.resolutionNotes().trim());
        rec.setResolvedBy(staffUserId);
        rec.setResolvedAt(Instant.now());
        WarehouseReconciliation saved = reconciliationRepository.save(rec);

        if (req.status() == WarehouseEnums.ReconciliationStatus.INVESTIGATION_FLAGGED) {
            item.setInspectionStatus(WarehouseEnums.InspectionStatus.QUARANTINED);
        } else if (req.status() == WarehouseEnums.ReconciliationStatus.REINSPECTION_REQUESTED) {
            WarehouseEnums.InspectionStatus otherBlock = highestRemainingReconciliationBlock(item.getId(), rec.getId());
            item.setInspectionStatus(otherBlock == WarehouseEnums.InspectionStatus.QUARANTINED
                    ? WarehouseEnums.InspectionStatus.QUARANTINED
                    : WarehouseEnums.InspectionStatus.REINSPECTION_REQUIRED);
        } else if (req.status() == WarehouseEnums.ReconciliationStatus.RESOLVED && Boolean.TRUE.equals(req.clearItemDiscrepancy())) {
            WarehouseEnums.InspectionStatus otherBlock = highestRemainingReconciliationBlock(item.getId(), rec.getId());
            if (otherBlock != null) {
                item.setInspectionStatus(otherBlock);
            } else {
                item.setInspectionStatus(WarehouseEnums.InspectionStatus.INSPECTED);
            }
        }
        inventoryItemRepository.save(item);

        auditEventRepository.save(WarehouseAuditEvent.of(
                item.getWarehouseId(), item.getId(), staffUserId, "OPERATIONS",
                "RECONCILIATION_RESOLVED",
                "Xử lý sai lệch kiểm kê: " + localizeReconciliationStatus(req.status()),
                req.resolutionNotes().trim()
        ));

        return toReconciliationDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ReconciliationDTO> listReconciliations(boolean openOnly) {
        List<WarehouseReconciliation> list = openOnly
                ? reconciliationRepository.findByStatusInOrderByVerifiedAtDesc(List.of(
                        WarehouseEnums.ReconciliationStatus.DISCREPANCY_OPEN,
                        WarehouseEnums.ReconciliationStatus.REINSPECTION_REQUESTED,
                        WarehouseEnums.ReconciliationStatus.INVESTIGATION_FLAGGED))
                : reconciliationRepository.findAllByOrderByVerifiedAtDesc();
        return list.stream().map(this::toReconciliationDto).toList();
    }

    // ==================== CONTROLLED OUTBOUND FULFILLMENT ====================

    @Override
    @Transactional(readOnly = true)
    public List<EligibleOutboundItemDTO> getEligibleOutboundQueue() {
        List<WarehouseInventoryItem> items = inventoryItemRepository.findAll().stream()
                .filter(i -> i.getCustodyStatus() == WarehouseEnums.PhysicalCustodyStatus.STORED
                        || i.getCustodyStatus() == WarehouseEnums.PhysicalCustodyStatus.RECEIVED
                        || i.getCustodyStatus() == WarehouseEnums.PhysicalCustodyStatus.OUTBOUND_PREP
                        || i.getCustodyStatus() == WarehouseEnums.PhysicalCustodyStatus.RETURNED)
                .sorted(Comparator.comparing(WarehouseInventoryItem::getUpdatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
        if (items.isEmpty()) return List.of();

        EnrichmentContext ctx = buildEnrichmentContext(items, null, null, null);
        List<EligibleOutboundItemDTO> queue = new ArrayList<>();

        for (WarehouseInventoryItem item : items) {
            InventoryItemSummaryDTO summary = toItemSummary(item, ctx);
            Order order = summary.orderId() != null ? ctx.ordersById.get(summary.orderId()) : null;
            ConsignmentRequest cr = ctx.consignmentsById.get(item.getConsignmentRequestId());
            Auction auction = ctx.auctionsByConsignmentId.get(item.getConsignmentRequestId());

            List<String> blockers = new ArrayList<>();
            WarehouseEnums.OutboundType suggestedType = WarehouseEnums.OutboundType.ORDER_FULFILLMENT;

            if (order != null) {
                suggestedType = WarehouseEnums.OutboundType.ORDER_FULFILLMENT;
                validateOrderOutboundEligibility(item, order, blockers);
            } else if (isEligibleForSellerReturn(cr, auction, item)) {
                suggestedType = WarehouseEnums.OutboundType.RETURN_TO_SELLER;
                if (isBlockedInspection(item.getInspectionStatus())) {
                    blockers.add("Trạng thái kiểm định (" + item.getInspectionStatus() + ") chưa cho phép xuất trả người bán.");
                }
            } else {
                continue; // Not yet at outbound stage (e.g., still awaiting/in live auction)
            }

            WarehouseOutboundRecord activeOut = outboundRepository.findByInventoryItemIdOrderByCreatedAtDesc(item.getId()).stream()
                    .filter(o -> o.getStatus() != WarehouseEnums.OutboundStatus.CANCELLED)
                    .findFirst().orElse(null);

            queue.add(new EligibleOutboundItemDTO(
                    item.getId(),
                    item.getConsignmentRequestId(),
                    item.getProductId(),
                    summary.productName(),
                    summary.productImageUrl(),
                    summary.locationCode(),
                    item.getCustodyStatus(),
                    item.getInspectionStatus(),
                    suggestedType,
                    order != null ? order.getId() : null,
                    order != null ? order.getStatus().name() : null,
                    order != null ? order.getPaymentStatus().name() : null,
                    order != null ? order.getShippingStatus().name() : null,
                    order != null ? order.getTrackingCode() : null,
                    blockers.isEmpty(),
                    blockers,
                    activeOut != null ? toOutboundDto(activeOut, summary.productName(), order) : null
            ));
        }
        return queue;
    }

    @Override
    @Transactional
    public OutboundRecordDTO prepareOutbound(String staffUserId, String inventoryItemId, OutboundPrepareRequest req) {
        requireOperationsStaff(staffUserId);

        WarehouseInventoryItem item = inventoryItemRepository.findByIdForUpdate(inventoryItemId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy vật phẩm trong kho."));

        if (isTerminalOutboundCustody(item.getCustodyStatus())) {
            throw new BusinessException(ErrorCode.CONFLICT, "Hiện vật đã rời kho trước đó, không thể xuất trùng.");
        }
        // Only block if an in-flight outbound record exists (an item previously RELEASED and then RETURNED from buyer
        // is allowed a new outbound cycle such as RETURN_TO_SELLER or a new relisted order!).
        if (outboundRepository.existsByInventoryItemIdAndStatusIn(item.getId(),
                List.of(WarehouseEnums.OutboundStatus.PICKING, WarehouseEnums.OutboundStatus.PACKED,
                        WarehouseEnums.OutboundStatus.HANDED_OVER))) {
            throw new BusinessException(ErrorCode.CONFLICT, "Hiện vật đã có phiếu xuất kho đang xử lý.");
        }
        if (isBlockedInspection(item.getInspectionStatus()) || hasUnresolvedReconciliations(item.getId(), null)) {
            throw new BusinessException(
                    ErrorCode.CONFLICT,
                    "Không thể chuẩn bị xuất kho khi hiện vật đang bị cách ly, có sai lệch hoặc cần tái kiểm định (" + localizeInspection(item.getInspectionStatus()) + ")."
            );
        }
        if (!req.conditionRecheckPassed()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Bắt buộc xác nhận kiểm tra lại tình trạng hiện vật trước khi xuất kho.");
        }

        String validatedPackEvidence = null;
        if (req.packingEvidenceUrl() != null && !req.packingEvidenceUrl().isBlank()) {
            validatedPackEvidence = evidenceValidator.validate(req.packingEvidenceUrl()).normalizedUrl();
        }

        Order linkedOrder = null;
        if (req.outboundType() == WarehouseEnums.OutboundType.ORDER_FULFILLMENT) {
            if (req.orderId() == null || req.orderId().isBlank()) {
                throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Xuất kho giao đơn hàng bắt buộc phải có mã đơn hàng (orderId).");
            }
            linkedOrder = orderRepository.findById(req.orderId().trim())
                    .orElseThrow(() -> new BusinessException(ErrorCode.ORDER_NOT_FOUND, "Không tìm thấy đơn hàng yêu cầu xuất kho."));
            if (outboundRepository.findByOrderId(linkedOrder.getId())
                    .filter(existing -> existing.getStatus() != WarehouseEnums.OutboundStatus.CANCELLED)
                    .isPresent()) {
                throw new BusinessException(ErrorCode.CONFLICT, "Đơn hàng này đã có phiếu xuất kho trước đó.");
            }

            // Verify order belongs to this item/auction
            if (!orderMatchesInventoryItem(linkedOrder, item)) {
                throw new BusinessException(ErrorCode.CONFLICT, "Đơn hàng không khớp với vật phẩm ký gửi này.");
            }
            List<String> blockers = new ArrayList<>();
            validateOrderOutboundEligibility(item, linkedOrder, blockers);
            if (!blockers.isEmpty()) {
                throw new BusinessException(ErrorCode.CONFLICT, String.join(" ", blockers));
            }
        } else {
            // RETURN_TO_SELLER: block if an active auction or active non-cancelled/non-returned order exists
            ConsignmentRequest cr = consignmentRequestRepository.findById(item.getConsignmentRequestId()).orElse(null);
            List<Auction> relatedAuctions = auctionRepository.findAllByProductId(item.getProductId()).stream()
                    .filter(a -> item.getConsignmentRequestId().equals(a.getConsignmentRequestId()))
                    .toList();
            Auction latestAuction = relatedAuctions.isEmpty() ? null : relatedAuctions.get(relatedAuctions.size() - 1);
            boolean hasRunningAuction = relatedAuctions.stream()
                    .anyMatch(a -> a.getStatus() == AuctionStatus.SCHEDULED || a.getStatus() == AuctionStatus.LIVE);
            boolean hasActiveOrder = !relatedAuctions.isEmpty() && orderRepository
                    .findByAuctionIdInOrderByCreatedAtDesc(relatedAuctions.stream().map(Auction::getId).collect(Collectors.toSet()))
                    .stream()
                    .anyMatch(o -> o.getStatus() != OrderStatus.CANCELLED && o.getStatus() != OrderStatus.RETURNED);
            if (hasRunningAuction || hasActiveOrder || !isEligibleForSellerReturn(cr, latestAuction, item)) {
                throw new BusinessException(ErrorCode.CONFLICT, "Hiện vật chưa đủ điều kiện xuất trả người bán (đang có phiên đấu giá hoặc đơn hàng đang hoạt động).");
            }
        }

        Instant now = Instant.now();
        WarehouseOutboundRecord record = new WarehouseOutboundRecord();
        record.setInventoryItemId(item.getId());
        record.setOutboundType(req.outboundType());
        record.setOrderId(linkedOrder != null ? linkedOrder.getId() : null);
        if (linkedOrder != null) {
            shipmentRepository.findByOrderId(linkedOrder.getId()).ifPresent(s -> record.setShipmentId(s.getId()));
        }
        record.setPickedBy(staffUserId);
        record.setPickedAt(now);
        record.setConditionRecheckPassed(true);
        record.setNotes(req.notes() != null ? req.notes().trim() : null);
        if (validatedPackEvidence != null) {
            record.setPackingEvidenceUrl(validatedPackEvidence);
            record.setPackedBy(staffUserId);
            record.setPackedAt(now);
            record.setStatus(WarehouseEnums.OutboundStatus.PACKED);
            // Save as warehouse evidence too
            WarehouseEvidence ev = new WarehouseEvidence();
            ev.setInventoryItemId(item.getId());
            ev.setEvidenceType(WarehouseEnums.EvidenceType.OUTBOUND_PACKAGING);
            ev.setFileUrl(validatedPackEvidence);
            ev.setCaption("Ảnh đóng gói trước xuất kho");
            ev.setSellerVisible(true);
            ev.setUploadedBy(staffUserId);
            evidenceRepository.save(ev);
        } else {
            record.setStatus(WarehouseEnums.OutboundStatus.PICKING);
        }

        WarehouseOutboundRecord saved = outboundRepository.save(record);

        item.setCustodyStatus(WarehouseEnums.PhysicalCustodyStatus.OUTBOUND_PREP);
        item.setResponsibleStaffId(staffUserId);
        inventoryItemRepository.save(item);

        WarehouseInventoryMovement move = new WarehouseInventoryMovement();
        move.setInventoryItemId(item.getId());
        move.setFromLocationId(item.getLocationId());
        move.setMovementType(WarehouseEnums.InventoryMovementType.OUTBOUND_PREP);
        move.setQuantity(Math.max(1, item.getPhysicalQuantity()));
        move.setReason("Lấy hàng và chuẩn bị xuất kho (" + localizeOutboundType(req.outboundType()) + ")");
        move.setPerformedBy(staffUserId);
        movementRepository.save(move);

        auditEventRepository.save(WarehouseAuditEvent.of(
                item.getWarehouseId(), item.getId(), staffUserId, "OPERATIONS",
                "OUTBOUND_PREPARED",
                "Khởi tạo phiếu xuất kho (" + localizeOutboundType(req.outboundType()) + ") — " + localizeOutboundStatus(saved.getStatus()),
                linkedOrder != null ? "orderId=" + linkedOrder.getId() : "RETURN_TO_SELLER"
        ));

        String prodName = productRepository.findById(item.getProductId()).map(Product::getName).orElse(item.getProductId());
        return toOutboundDto(saved, prodName, linkedOrder);
    }

    @Override
    @Transactional
    public OutboundRecordDTO markOutboundPacked(String staffUserId, String outboundRecordId, OutboundHandoverRequest req) {
        requireOperationsStaff(staffUserId);

        WarehouseOutboundRecord record = outboundRepository.findById(outboundRecordId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy phiếu xuất kho."));
        if (record.getStatus() != WarehouseEnums.OutboundStatus.PICKING) {
            throw new BusinessException(ErrorCode.CONFLICT, "Chỉ phiếu xuất kho đang PICKING mới có thể xác nhận đóng gói.");
        }

        if (req != null && req.packingEvidenceUrl() != null && !req.packingEvidenceUrl().isBlank()) {
            String validUrl = evidenceValidator.validate(req.packingEvidenceUrl()).normalizedUrl();
            record.setPackingEvidenceUrl(validUrl);
            WarehouseEvidence ev = new WarehouseEvidence();
            ev.setInventoryItemId(record.getInventoryItemId());
            ev.setEvidenceType(WarehouseEnums.EvidenceType.OUTBOUND_PACKAGING);
            ev.setFileUrl(validUrl);
            ev.setCaption("Ảnh đóng gói xuất kho");
            ev.setSellerVisible(true);
            ev.setUploadedBy(staffUserId);
            evidenceRepository.save(ev);
        }
        record.setStatus(WarehouseEnums.OutboundStatus.PACKED);
        record.setPackedBy(staffUserId);
        record.setPackedAt(Instant.now());
        if (req != null && req.notes() != null && !req.notes().isBlank()) {
            record.setNotes(req.notes().trim());
        }
        WarehouseOutboundRecord saved = outboundRepository.save(record);

        WarehouseInventoryItem item = inventoryItemRepository.findById(record.getInventoryItemId()).orElse(null);
        Order order = record.getOrderId() != null ? orderRepository.findById(record.getOrderId()).orElse(null) : null;
        String prodName = item != null ? productRepository.findById(item.getProductId()).map(Product::getName).orElse(item.getProductId()) : "";

        auditEventRepository.save(WarehouseAuditEvent.of(
                item != null ? item.getWarehouseId() : null, record.getInventoryItemId(), staffUserId, "OPERATIONS",
                "OUTBOUND_PACKED",
                "Hoàn tất đóng gói phiếu xuất kho " + record.getId(),
                record.getNotes()
        ));

        return toOutboundDto(saved, prodName, order);
    }

    @Override
    @Transactional
    public OutboundRecordDTO completeOutboundHandover(String staffUserId, String outboundRecordId, OutboundHandoverRequest req) {
        requireOperationsStaff(staffUserId);

        WarehouseOutboundRecord record = outboundRepository.findByIdForUpdate(outboundRecordId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy phiếu xuất kho."));
        if (record.getStatus() == WarehouseEnums.OutboundStatus.RELEASED) {
            throw new BusinessException(ErrorCode.CONFLICT, "Phiếu xuất kho này đã hoàn tất bàn giao trước đó.");
        }
        if (record.getStatus() == WarehouseEnums.OutboundStatus.PICKING) {
            throw new BusinessException(ErrorCode.CONFLICT, "Phải hoàn tất xác nhận đóng gói (PACKED) trước khi bàn giao xuất kho.");
        }
        if (record.getStatus() != WarehouseEnums.OutboundStatus.PACKED
                && record.getStatus() != WarehouseEnums.OutboundStatus.HANDED_OVER) {
            throw new BusinessException(ErrorCode.CONFLICT, "Trạng thái phiếu xuất kho không hợp lệ để hoàn tất bàn giao.");
        }

        WarehouseInventoryItem item = inventoryItemRepository.findByIdForUpdate(record.getInventoryItemId())
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy vật phẩm trong kho."));

        if (isTerminalOutboundCustody(item.getCustodyStatus())) {
            throw new BusinessException(ErrorCode.CONFLICT, "Hiện vật đã rời kho trước đó.");
        }
        if (isBlockedInspection(item.getInspectionStatus()) || hasUnresolvedReconciliations(item.getId(), null)) {
            throw new BusinessException(ErrorCode.CONFLICT, "Không thể bàn giao xuất kho khi hiện vật đang có sai lệch hoặc bị cách ly.");
        }

        Order order = record.getOrderId() != null ? orderRepository.findById(record.getOrderId()).orElse(null) : null;
        if (record.getOutboundType() == WarehouseEnums.OutboundType.ORDER_FULFILLMENT) {
            if (order == null) {
                throw new BusinessException(ErrorCode.ORDER_NOT_FOUND, "Không tìm thấy đơn hàng liên kết.");
            }
            List<String> blockers = new ArrayList<>();
            validateOrderOutboundEligibility(item, order, blockers);
            if (!blockers.isEmpty()) {
                throw new BusinessException(ErrorCode.CONFLICT, String.join(" ", blockers));
            }
            shipmentRepository.findByOrderId(order.getId()).ifPresent(s -> record.setShipmentId(s.getId()));
        }

        // Release storage cell occupancy safely
        String releasedFromLocId = item.getLocationId();
        String releasedFromLocCode = null;
        if (releasedFromLocId != null) {
            WarehouseStorageLocation loc = locationRepository.findByIdForUpdate(releasedFromLocId).orElse(null);
            if (loc != null) {
                releasedFromLocCode = loc.getLocationCode();
                loc.setCurrentOccupancy(Math.max(0, loc.getCurrentOccupancy() - 1));
                if (loc.getStatus() == WarehouseEnums.StorageLocationStatus.OCCUPIED
                        && loc.getCurrentOccupancy() < loc.getCapacity()) {
                    loc.setStatus(WarehouseEnums.StorageLocationStatus.AVAILABLE);
                }
                locationRepository.save(loc);
            }
        }

        Instant now = Instant.now();
        record.setStatus(WarehouseEnums.OutboundStatus.RELEASED);
        record.setReleasedBy(staffUserId);
        record.setReleasedAt(now);
        if (req != null && req.handoverReference() != null && !req.handoverReference().isBlank()) {
            record.setHandoverReference(req.handoverReference().trim());
        } else if (order != null && order.getTrackingCode() != null) {
            record.setHandoverReference(order.getTrackingCode());
        }
        if (req != null && req.notes() != null && !req.notes().isBlank()) {
            record.setNotes(req.notes().trim());
        }
        WarehouseOutboundRecord saved = outboundRepository.save(record);

        item.setZoneId(null);
        item.setLocationId(null);
        item.setPhysicalQuantity(0);
        item.setReleasedAt(now);
        item.setCustodyStatus(record.getOutboundType() == WarehouseEnums.OutboundType.RETURN_TO_SELLER
                ? WarehouseEnums.PhysicalCustodyStatus.RETURNED_TO_SELLER
                : WarehouseEnums.PhysicalCustodyStatus.RELEASED);
        inventoryItemRepository.save(item);

        // Log WMS movement
        WarehouseInventoryMovement move = new WarehouseInventoryMovement();
        move.setInventoryItemId(item.getId());
        move.setFromLocationId(releasedFromLocId);
        move.setToLocationId(null);
        move.setMovementType(record.getOutboundType() == WarehouseEnums.OutboundType.RETURN_TO_SELLER
                ? WarehouseEnums.InventoryMovementType.RETURN_TO_SELLER
                : WarehouseEnums.InventoryMovementType.OUTBOUND_RELEASE);
        move.setQuantity(Math.max(1, item.getReceivedQuantity()));
        move.setReason("Hoàn tất bàn giao xuất kho (" + localizeOutboundType(record.getOutboundType()) + ")" +
                (record.getHandoverReference() != null ? " — Mã bàn giao: " + record.getHandoverReference() : ""));
        move.setPerformedBy(staffUserId);
        movementRepository.save(move);

        // Also record legacy warehouse_movements milestone
        legacyMovementRepository.save(new WarehouseMovement(
                UUID.randomUUID().toString(),
                item.getProductId(),
                record.getOutboundType() == WarehouseEnums.OutboundType.RETURN_TO_SELLER ? "OUTBOUND_RETURN_SELLER" : "OUTBOUND_BUYER",
                order != null ? order.getId() : item.getConsignmentRequestId(),
                staffUserId,
                record.getHandoverReference(),
                order != null ? "GHN" : "TORII_WAREHOUSE",
                record.getNotes()
        ));

        auditEventRepository.save(WarehouseAuditEvent.of(
                item.getWarehouseId(), item.getId(), staffUserId, "OPERATIONS",
                "OUTBOUND_RELEASED",
                "Xuất kho bàn giao thành công" + (releasedFromLocCode != null ? " (giải phóng ô " + releasedFromLocCode + ")" : ""),
                "outboundId=" + saved.getId() + ", ref=" + saved.getHandoverReference()
        ));

        String prodName = productRepository.findById(item.getProductId()).map(Product::getName).orElse(item.getProductId());
        return toOutboundDto(saved, prodName, order);
    }

    // ==================== AUCTION READINESS & SELLER PRIVACY VIEW ====================

    @Override
    @Transactional(readOnly = true)
    public List<AuctionReadinessDTO> listAuctionReadiness() {
        List<ConsignmentRequest> premiums = consignmentRequestRepository.findAll().stream()
                .filter(cr -> cr.getServiceType() == ConsignmentServiceType.PREMIUM)
                .toList();
        if (premiums.isEmpty()) return List.of();
        List<String> crIds = premiums.stream().map(ConsignmentRequest::getId).toList();
        Map<String, WarehouseInventoryItem> itemMap = inventoryItemRepository.findByConsignmentRequestIdIn(crIds).stream()
                .collect(Collectors.toMap(WarehouseInventoryItem::getConsignmentRequestId, Function.identity(), (a, b) -> a));
        Map<String, Product> productMap = productRepository.findAllById(
                        premiums.stream().map(ConsignmentRequest::getProductId).collect(Collectors.toSet()))
                .stream().collect(Collectors.toMap(Product::getId, Function.identity()));
        Map<String, String> catMap = categoryRepository.findAll().stream()
                .collect(Collectors.toMap(Category::getId, Category::getName));
        Map<String, String> locCodeMap = locationRepository.findAllById(
                        itemMap.values().stream().map(WarehouseInventoryItem::getLocationId).filter(Objects::nonNull).collect(Collectors.toSet()))
                .stream().collect(Collectors.toMap(WarehouseStorageLocation::getId, WarehouseStorageLocation::getLocationCode));
        Map<String, Auction> auctionByCr = new HashMap<>();
        for (Auction a : auctionRepository.findByConsignmentRequestIdIn(crIds)) {
            if (a.getConsignmentRequestId() != null) {
                Auction existing = auctionByCr.get(a.getConsignmentRequestId());
                if (existing == null || isActiveAuction(a)) {
                    auctionByCr.put(a.getConsignmentRequestId(), a);
                }
            }
        }

        List<AuctionReadinessDTO> result = new ArrayList<>();
        for (ConsignmentRequest cr : premiums) {
            WarehouseInventoryItem item = itemMap.get(cr.getId());
            Product p = productMap.get(cr.getProductId());
            result.add(buildAuctionReadiness(cr, item, p, auctionByCr.get(cr.getId()), catMap, locCodeMap));
        }
        return result;
    }

    @Override
    @Transactional(readOnly = true)
    public AuctionReadinessDTO getAuctionReadinessForConsignment(String consignmentRequestId) {
        ConsignmentRequest cr = consignmentRequestRepository.findById(consignmentRequestId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy hồ sơ ký gửi."));
        WarehouseInventoryItem item = inventoryItemRepository.findByConsignmentRequestId(consignmentRequestId).orElse(null);
        Product p = productRepository.findById(cr.getProductId()).orElse(null);
        Map<String, String> catMap = categoryRepository.findAll().stream()
                .collect(Collectors.toMap(Category::getId, Category::getName));
        Map<String, String> locCodeMap = new HashMap<>();
        if (item != null && item.getLocationId() != null) {
            locationRepository.findById(item.getLocationId()).ifPresent(l -> locCodeMap.put(l.getId(), l.getLocationCode()));
        }
        Auction linkedAuction = auctionRepository.findByConsignmentRequestId(consignmentRequestId).orElse(null);
        return buildAuctionReadiness(cr, item, p, linkedAuction, catMap, locCodeMap);
    }

    @Override
    @Transactional(readOnly = true)
    public SellerCustodyViewDTO getSellerCustodyView(String sellerUserId, String consignmentRequestId) {
        ConsignmentRequest cr = consignmentRequestRepository.findById(consignmentRequestId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy hồ sơ ký gửi."));
        if (!cr.getSellerId().equals(sellerUserId)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Bạn chỉ có quyền xem trạng thái lưu ký cho hồ sơ ký gửi của chính mình.");
        }
        Product product = productRepository.findById(cr.getProductId()).orElse(null);
        WarehouseInventoryItem item = inventoryItemRepository.findByConsignmentRequestId(consignmentRequestId).orElse(null);

        if (item == null) {
            return new SellerCustodyViewDTO(
                    cr.getId(), cr.getProductId(),
                    product != null ? product.getName() : cr.getProductId(),
                    cr.getServiceType().name(),
                    WarehouseEnums.PhysicalCustodyStatus.AWAITING_INBOUND,
                    WarehouseEnums.InspectionStatus.PENDING_INSPECTION,
                    null, null, null,
                    cr.isPhysicalCustody(), false,
                    null, null, null, null,
                    List.of()
            );
        }

        // ONLY seller_visible = true evidence; NEVER expose warehouseId, zoneId, locationId, locationCode!
        List<SellerEvidenceDTO> permitted = evidenceRepository
                .findByInventoryItemIdAndSellerVisibleTrueOrderByUploadedAtDesc(item.getId())
                .stream()
                .map(e -> new SellerEvidenceDTO(e.getId(), e.getEvidenceType(), e.getFileUrl(), e.getCaption(), e.getUploadedAt()))
                .toList();

        boolean discrepancyOpen = item.getInspectionStatus() == WarehouseEnums.InspectionStatus.DISCREPANCY_DETECTED
                || item.getInspectionStatus() == WarehouseEnums.InspectionStatus.QUARANTINED;

        return new SellerCustodyViewDTO(
                cr.getId(),
                cr.getProductId(),
                product != null ? product.getName() : cr.getProductId(),
                cr.getServiceType().name(),
                item.getCustodyStatus(),
                item.getInspectionStatus(),
                item.getConditionGrade(),
                item.getConditionNotes(),
                item.getAccessoriesNotes(),
                cr.isPhysicalCustody(),
                discrepancyOpen,
                item.getReceivedAt(),
                item.getStoredAt(),
                item.getLastVerifiedAt(),
                item.getReleasedAt(),
                permitted
        );
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponseDTO<AuditEventDTO> getAuditEvents(String warehouseId, int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        List<WarehouseAuditEvent> events;
        long total;
        int totalPages;
        if (warehouseId != null && !warehouseId.isBlank()) {
            events = auditEventRepository.findTop100ByWarehouseIdOrderByCreatedAtDesc(warehouseId);
            total = events.size();
            totalPages = 1;
        } else {
            Page<WarehouseAuditEvent> paged = auditEventRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(safePage, safeSize));
            events = paged.getContent();
            total = paged.getTotalElements();
            totalPages = paged.getTotalPages();
        }
        Map<String, String> actorNames = userRepository.findAllById(
                        events.stream().map(WarehouseAuditEvent::getActorId).collect(Collectors.toSet()))
                .stream().collect(Collectors.toMap(User::getId, this::displayName));
        List<AuditEventDTO> content = events.stream()
                .map(e -> new AuditEventDTO(
                        e.getId(), e.getWarehouseId(), e.getInventoryItemId(),
                        e.getActorId(), actorNames.getOrDefault(e.getActorId(), e.getActorId()),
                        e.getActorRole(), e.getEventType(), e.getSummary(), e.getDetails(), e.getCreatedAt()
                ))
                .toList();
        return new PageResponseDTO<>(content, safePage, safeSize, total, totalPages);
    }

    // ==================== PRIVATE VALIDATION & MAPPING HELPERS ====================

    private void requireOperationsStaff(String userId) {
        if (!staffGroupMembershipRepository.existsByUserIdAndGroupCode(userId, StaffGroup.OPERATIONS)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Chỉ nhân sự nhóm OPERATIONS (Vận hành Kho) mới có quyền thực hiện thao tác kho vật lý.");
        }
    }

    private WarehouseZone validateTargetLocationForItem(WarehouseInventoryItem item, WarehouseStorageLocation targetLoc, boolean explicitQuarantineMove) {
        Warehouse targetWh = warehouseRepository.findById(targetLoc.getWarehouseId())
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy kho đích."));
        if (targetWh.getStatus() != WarehouseEnums.WarehouseStatus.ACTIVE) {
            throw new BusinessException(ErrorCode.CONFLICT, "Kho " + targetWh.getCode() + " hiện không hoạt động (" + targetWh.getStatus() + ").");
        }
        WarehouseZone targetZone = zoneRepository.findById(targetLoc.getZoneId())
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy khu vực đích."));
        if (!targetZone.isActive()) {
            throw new BusinessException(ErrorCode.CONFLICT, "Khu vực " + targetZone.getCode() + " đã bị vô hiệu hóa.");
        }
        if (targetLoc.getStatus() == WarehouseEnums.StorageLocationStatus.UNAVAILABLE) {
            throw new BusinessException(ErrorCode.CONFLICT, "Ô lưu trữ " + targetLoc.getLocationCode() + " đang bị khóa/không khả dụng (UNAVAILABLE).");
        }
        if (targetLoc.getCurrentOccupancy() >= targetLoc.getCapacity()
                || targetLoc.getStatus() == WarehouseEnums.StorageLocationStatus.OCCUPIED) {
            throw new BusinessException(ErrorCode.CONFLICT, "Ô lưu trữ " + targetLoc.getLocationCode() + " đã đầy (sức chứa tối đa: " + targetLoc.getCapacity() + ").");
        }
        if (isStagingOnlyZone(targetZone.getStorageType())) {
            throw new BusinessException(ErrorCode.CONFLICT, "Không thể xếp lưu kho cố định vào khu vực tạm (" + targetZone.getStorageType() + ").");
        }
        if (targetZone.getStorageType() == WarehouseEnums.StorageType.QUARANTINE_AREA) {
            boolean allowedInQuarantine = explicitQuarantineMove
                    || item.getInspectionStatus() == WarehouseEnums.InspectionStatus.QUARANTINED
                    || item.getInspectionStatus() == WarehouseEnums.InspectionStatus.DISCREPANCY_DETECTED
                    || item.getInspectionStatus() == WarehouseEnums.InspectionStatus.REINSPECTION_REQUIRED;
            if (!allowedInQuarantine) {
                throw new BusinessException(ErrorCode.CONFLICT, "Chỉ hiện vật cần cách ly hoặc có sai lệch mới được xếp vào khu vực cách ly (QUARANTINE).");
            }
            return targetZone;
        }
        if (!targetZone.getAllowedCategoryIds().isEmpty() && !targetZone.getAllowedCategoryIds().contains(item.getCategoryId())) {
            String itemCat = categoryRepository.findById(item.getCategoryId()).map(Category::getName).orElse(item.getCategoryId());
            throw new BusinessException(
                    ErrorCode.CONFLICT,
                    "Danh mục sản phẩm '" + itemCat + "' không tương thích với khu vực '" + targetZone.getName() + "' (" + targetZone.getCode() + ")."
            );
        }
        return targetZone;
    }

    private boolean isStagingOnlyZone(WarehouseEnums.StorageType type) {
        return type == WarehouseEnums.StorageType.INBOUND_STAGING
                || type == WarehouseEnums.StorageType.INSPECTION_AREA
                || type == WarehouseEnums.StorageType.OUTBOUND_STAGING;
    }

    private boolean isBlockedInspection(WarehouseEnums.InspectionStatus status) {
        return status == WarehouseEnums.InspectionStatus.QUARANTINED
                || status == WarehouseEnums.InspectionStatus.DISCREPANCY_DETECTED
                || status == WarehouseEnums.InspectionStatus.REINSPECTION_REQUIRED;
    }

    private void validateOrderOutboundEligibility(WarehouseInventoryItem item, Order order, List<String> blockers) {
        if (isBlockedInspection(item.getInspectionStatus())) {
            blockers.add("Hiện vật đang bị cách ly hoặc có sai lệch (" + localizeInspection(item.getInspectionStatus()) + ").");
        }
        if (order.getOrderType() != OrderType.PREMIUM_AUCTION) {
            blockers.add("Chỉ đơn hàng đấu giá lưu ký Premium mới xuất kho từ kho vật lý.");
        }
        if (order.getStatus() == OrderStatus.CANCELLED
                || order.getStatus() == OrderStatus.RETURNED
                || order.getPaymentStatus() == PaymentStatus.REFUNDED) {
            blockers.add("Đơn hàng đã bị hủy, hoàn trả hoặc hoàn tiền.");
        }
        if (order.getMethod() == PaymentMethod.VNPAY && order.getPaymentStatus() != PaymentStatus.PAID) {
            blockers.add("Đơn hàng chưa hoàn tất thanh toán trực tuyến.");
        }
        if (order.getStatus() != OrderStatus.CONFIRMED && order.getStatus() != OrderStatus.SHIPPING) {
            blockers.add("Đơn hàng chưa ở trạng thái sẵn sàng xuất kho (" + localizeOrderStatus(order.getStatus()) + ").");
        }
    }

    private String localizeOrderStatus(OrderStatus status) {
        if (status == null) return "Không xác định";
        return switch (status) {
            case PAYMENT_PENDING -> "Chờ thanh toán";
            case AWAITING_SELLER -> "Chờ xác nhận";
            case CONFIRMED -> "Đã xác nhận";
            case SHIPPING -> "Đang giao";
            case DELIVERED -> "Đã giao";
            case COMPLETED -> "Hoàn tất";
            case CANCELLED -> "Đã hủy";
            case RETURNED -> "Đã hoàn hàng";
        };
    }

    private boolean isEligibleForSellerReturn(ConsignmentRequest cr, Auction auction, WarehouseInventoryItem item) {
        if (item.getCustodyStatus() == WarehouseEnums.PhysicalCustodyStatus.RETURNED) {
            return true;
        }
        if (cr != null && (cr.getStatus() == ConsignmentStatus.CANCELLED || cr.getStatus() == ConsignmentStatus.WITHDRAWN)) {
            return true;
        }
        if (auction != null && (auction.getStatus() == AuctionStatus.UNSOLD
                || auction.getStatus() == AuctionStatus.CANCELLED
                || auction.getStatus() == AuctionStatus.DEFAULTED)) {
            return true;
        }
        return false;
    }

    private boolean orderMatchesInventoryItem(Order order, WarehouseInventoryItem item) {
        if (order.getAuctionId() != null) {
            Optional<Auction> aucOpt = auctionRepository.findById(order.getAuctionId());
            if (aucOpt.isPresent()) {
                Auction auc = aucOpt.get();
                if (item.getConsignmentRequestId().equals(auc.getConsignmentRequestId())
                        || item.getProductId().equals(auc.getProductId())) {
                    return true;
                }
            }
        }
        return order.getItems() != null && order.getItems().stream()
                .anyMatch(oi -> item.getProductId().equals(oi.getProductId()));
    }

    private Optional<WarehouseInventoryItem> resolveInventoryItemForOrder(Order order) {
        if (order.getAuctionId() != null) {
            Optional<Auction> aucOpt = auctionRepository.findById(order.getAuctionId());
            if (aucOpt.isPresent() && aucOpt.get().getConsignmentRequestId() != null) {
                Optional<WarehouseInventoryItem> byCr = inventoryItemRepository.findByConsignmentRequestId(aucOpt.get().getConsignmentRequestId());
                if (byCr.isPresent()) return byCr;
            }
            if (aucOpt.isPresent()) {
                Optional<WarehouseInventoryItem> byProd = inventoryItemRepository.findByProductId(aucOpt.get().getProductId());
                if (byProd.isPresent()) return byProd;
            }
        }
        if (order.getItems() != null) {
            for (OrderItem oi : order.getItems()) {
                Optional<WarehouseInventoryItem> byProd = inventoryItemRepository.findByProductId(oi.getProductId());
                if (byProd.isPresent()) return byProd;
            }
        }
        return Optional.empty();
    }

    private AuctionReadinessDTO buildAuctionReadiness(
            ConsignmentRequest cr,
            WarehouseInventoryItem item,
            Product p,
            Auction linkedAuction,
            Map<String, String> catMap,
            Map<String, String> locCodeMap
    ) {
        List<String> blockers = new ArrayList<>();
        if (linkedAuction != null && isActiveAuction(linkedAuction)) {
            blockers.add("Hồ sơ đã được gắn phiên đấu giá đang hoạt động (" + linkedAuction.getStatus() + ").");
        }
        if (cr.getStatus() != ConsignmentStatus.FEE_PAID && cr.getStatus() != ConsignmentStatus.UNSOLD) {
            blockers.add("Hồ sơ ký gửi chưa ở trạng thái sẵn sàng lập lịch.");
        }
        if (cr.getServiceType() == ConsignmentServiceType.PREMIUM) {
            if (!cr.isPhysicalCustody()) {
                blockers.add("Chưa xác nhận tiếp nhận lưu ký vật lý tại kho.");
            }
            if (item == null) {
                blockers.add("Chưa có hồ sơ nhập kho vật lý.");
            } else {
                blockers.addAll(getSchedulingBlockers(cr.getId()));
            }
        }
        return new AuctionReadinessDTO(
                cr.getId(),
                item != null ? item.getId() : null,
                cr.getProductId(),
                p != null ? p.getName() : cr.getProductId(),
                p != null ? catMap.getOrDefault(p.getCategoryId(), p.getCategoryId()) : null,
                item != null ? item.getCustodyStatus() : WarehouseEnums.PhysicalCustodyStatus.AWAITING_INBOUND,
                item != null ? item.getInspectionStatus() : WarehouseEnums.InspectionStatus.PENDING_INSPECTION,
                item != null && item.getLocationId() != null ? locCodeMap.get(item.getLocationId()) : null,
                cr.isPhysicalCustody(),
                blockers.isEmpty(),
                blockers,
                item != null ? item.getReceivedAt() : null,
                item != null ? item.getStoredAt() : null,
                p != null ? p.getImageUrl() : null,
                cr.getStatus().name(),
                linkedAuction != null ? linkedAuction.getId() : null,
                linkedAuction != null ? linkedAuction.getStatus().name() : null
        );
    }

    private InventoryItemDetailDTO buildItemDetail(WarehouseInventoryItem item) {
        EnrichmentContext ctx = buildEnrichmentContext(List.of(item), null, null, null);
        InventoryItemSummaryDTO summary = toItemSummary(item, ctx);
        Product product = ctx.products.get(item.getProductId());

        List<WarehouseInspection> inspections = inspectionRepository.findByInventoryItemIdOrderByInspectedAtDesc(item.getId());
        List<WarehouseEvidence> evidence = evidenceRepository.findByInventoryItemIdOrderByUploadedAtDesc(item.getId());
        List<WarehouseInventoryMovement> movements = movementRepository.findByInventoryItemIdOrderByCreatedAtDesc(item.getId());
        List<WarehouseReconciliation> recs = reconciliationRepository.findByInventoryItemIdOrderByVerifiedAtDesc(item.getId());
        List<WarehouseOutboundRecord> outs = outboundRepository.findByInventoryItemIdOrderByCreatedAtDesc(item.getId());
        List<WarehouseAuditEvent> audits = auditEventRepository.findTop100ByInventoryItemIdOrderByCreatedAtDesc(item.getId());

        Set<String> userIds = new HashSet<>();
        if (item.getResponsibleStaffId() != null) userIds.add(item.getResponsibleStaffId());
        inspections.forEach(i -> userIds.add(i.getInspectorId()));
        movements.forEach(m -> userIds.add(m.getPerformedBy()));
        recs.forEach(r -> userIds.add(r.getVerifiedBy()));
        audits.forEach(a -> userIds.add(a.getActorId()));
        Map<String, String> userNames = userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(User::getId, this::displayName));

        Set<String> locIds = new HashSet<>();
        movements.forEach(m -> {
            if (m.getFromLocationId() != null) locIds.add(m.getFromLocationId());
            if (m.getToLocationId() != null) locIds.add(m.getToLocationId());
        });
        recs.forEach(r -> { if (r.getLocationId() != null) locIds.add(r.getLocationId()); });
        Map<String, String> locCodes = locationRepository.findAllById(locIds).stream()
                .collect(Collectors.toMap(WarehouseStorageLocation::getId, WarehouseStorageLocation::getLocationCode));

        List<InspectionDTO> inspDtos = inspections.stream().map(i -> new InspectionDTO(
                i.getId(), i.getInventoryItemId(), i.getInspectionType(), i.getInspectorId(),
                userNames.getOrDefault(i.getInspectorId(), i.getInspectorId()),
                i.getConditionGrade(), i.getPackagingCondition(), i.isAccessoriesVerified(),
                i.getObservations(), i.getDiscrepancySummary(), i.getOutcome(), i.getInspectedAt()
        )).toList();

        List<EvidenceDTO> evDtos = evidence.stream().map(this::toEvidenceDto).toList();

        List<MovementDTO> moveDtos = movements.stream().map(m -> new MovementDTO(
                m.getId(), m.getInventoryItemId(),
                m.getFromLocationId(), m.getFromLocationId() != null ? locCodes.get(m.getFromLocationId()) : null,
                m.getToLocationId(), m.getToLocationId() != null ? locCodes.get(m.getToLocationId()) : null,
                m.getMovementType(), m.getQuantity(), m.getReason(), m.getStatus(),
                m.getPerformedBy(), userNames.getOrDefault(m.getPerformedBy(), m.getPerformedBy()),
                m.getNotes(), m.getCreatedAt()
        )).toList();

        List<ReconciliationDTO> recDtos = recs.stream().map(r -> new ReconciliationDTO(
                r.getId(), r.getInventoryItemId(), summary.productName(),
                r.getLocationId(), r.getLocationId() != null ? locCodes.get(r.getLocationId()) : null,
                r.getExpectedQuantity(), r.getCountedQuantity(),
                r.isLocationMatched(), r.isConditionChanged(), r.getDiscrepancyType(), r.getStatus(),
                r.getNotes(), r.getResolutionNotes(),
                r.getVerifiedBy(), userNames.getOrDefault(r.getVerifiedBy(), r.getVerifiedBy()),
                r.getResolvedBy(), r.getVerifiedAt(), r.getResolvedAt(),
                item.getPhysicalQuantity(), summary.locationCode(),
                item.getCustodyStatus(), item.getInspectionStatus()
        )).toList();

        Order linkedOrder = summary.orderId() != null ? ctx.ordersById.get(summary.orderId()) : null;
        List<OutboundRecordDTO> outDtos = outs.stream()
                .map(o -> toOutboundDto(o, summary.productName(), linkedOrder))
                .toList();

        List<AuditEventDTO> auditDtos = audits.stream().map(a -> new AuditEventDTO(
                a.getId(), a.getWarehouseId(), a.getInventoryItemId(),
                a.getActorId(), userNames.getOrDefault(a.getActorId(), a.getActorId()),
                a.getActorRole(), a.getEventType(), a.getSummary(), a.getDetails(), a.getCreatedAt()
        )).toList();

        return new InventoryItemDetailDTO(
                summary,
                product != null ? product.getDescription() : null,
                product != null ? product.getBrand() : null,
                product != null ? product.getPrice() : null,
                item.getConditionNotes(),
                item.getAccessoriesNotes(),
                item.getReceiptId(),
                item.getResponsibleStaffId(),
                item.getResponsibleStaffId() != null ? userNames.getOrDefault(item.getResponsibleStaffId(), item.getResponsibleStaffId()) : null,
                inspDtos, evDtos, moveDtos, recDtos, outDtos, auditDtos
        );
    }

    private static final class EnrichmentContext {
        Map<String, Product> products = new HashMap<>();
        Map<String, String> categories = new HashMap<>();
        Map<String, String> sellers = new HashMap<>();
        Map<String, Warehouse> warehouses = new HashMap<>();
        Map<String, WarehouseZone> zones = new HashMap<>();
        Map<String, WarehouseStorageLocation> locations = new HashMap<>();
        Map<String, ConsignmentRequest> consignmentsById = new HashMap<>();
        Map<String, Auction> auctionsByConsignmentId = new HashMap<>();
        Map<String, Order> ordersByAuctionId = new HashMap<>();
        Map<String, Order> ordersById = new HashMap<>();
        Map<String, Long> evidenceCounts = new HashMap<>();
    }

    private EnrichmentContext buildEnrichmentContext(
            List<WarehouseInventoryItem> items,
            List<Warehouse> preloadedWh,
            List<WarehouseZone> preloadedZones,
            List<WarehouseStorageLocation> preloadedLocs
    ) {
        EnrichmentContext ctx = new EnrichmentContext();
        if (items.isEmpty()) {
            categoryRepository.findAll().forEach(c -> ctx.categories.put(c.getId(), c.getName()));
            return ctx;
        }
        Set<String> prodIds = items.stream().map(WarehouseInventoryItem::getProductId).collect(Collectors.toSet());
        Set<String> sellerIds = items.stream().map(WarehouseInventoryItem::getSellerId).collect(Collectors.toSet());
        Set<String> crIds = items.stream().map(WarehouseInventoryItem::getConsignmentRequestId).collect(Collectors.toSet());
        Set<String> itemIds = items.stream().map(WarehouseInventoryItem::getId).collect(Collectors.toSet());

        productRepository.findAllById(prodIds).forEach(p -> ctx.products.put(p.getId(), p));
        categoryRepository.findAll().forEach(c -> ctx.categories.put(c.getId(), c.getName()));
        userRepository.findAllById(sellerIds).forEach(u -> ctx.sellers.put(u.getId(), displayName(u)));
        consignmentRequestRepository.findAllById(crIds).forEach(cr -> ctx.consignmentsById.put(cr.getId(), cr));

        if (preloadedWh != null) preloadedWh.forEach(w -> ctx.warehouses.put(w.getId(), w));
        else {
            Set<String> whIds = items.stream().map(WarehouseInventoryItem::getWarehouseId).filter(Objects::nonNull).collect(Collectors.toSet());
            warehouseRepository.findAllById(whIds).forEach(w -> ctx.warehouses.put(w.getId(), w));
        }

        if (preloadedZones != null) preloadedZones.forEach(z -> ctx.zones.put(z.getId(), z));
        else {
            Set<String> zIds = items.stream().map(WarehouseInventoryItem::getZoneId).filter(Objects::nonNull).collect(Collectors.toSet());
            zoneRepository.findAllById(zIds).forEach(z -> ctx.zones.put(z.getId(), z));
        }

        if (preloadedLocs != null) preloadedLocs.forEach(l -> ctx.locations.put(l.getId(), l));
        else {
            Set<String> lIds = items.stream().map(WarehouseInventoryItem::getLocationId).filter(Objects::nonNull).collect(Collectors.toSet());
            locationRepository.findAllById(lIds).forEach(l -> ctx.locations.put(l.getId(), l));
        }

        List<Auction> matchedAuctions = auctionRepository.findByConsignmentRequestIdIn(crIds);
        matchedAuctions.forEach(a -> {
            if (a.getConsignmentRequestId() != null) {
                ctx.auctionsByConsignmentId.put(a.getConsignmentRequestId(), a);
            }
        });
        if (!matchedAuctions.isEmpty()) {
            Set<String> aucIds = matchedAuctions.stream().map(Auction::getId).collect(Collectors.toSet());
            for (Order ord : orderRepository.findByAuctionIdInOrderByCreatedAtDesc(aucIds)) {
                if (ord.getAuctionId() != null && !ctx.ordersByAuctionId.containsKey(ord.getAuctionId())) {
                    ctx.ordersByAuctionId.put(ord.getAuctionId(), ord);
                    ctx.ordersById.put(ord.getId(), ord);
                }
            }
        }

        evidenceRepository.findByInventoryItemIdIn(itemIds)
                .forEach(ev -> ctx.evidenceCounts.merge(ev.getInventoryItemId(), 1L, Long::sum));

        return ctx;
    }

    private InventoryItemSummaryDTO toItemSummary(WarehouseInventoryItem item, EnrichmentContext ctx) {
        Product p = ctx.products.get(item.getProductId());
        Warehouse wh = item.getWarehouseId() != null ? ctx.warehouses.get(item.getWarehouseId()) : null;
        WarehouseZone z = item.getZoneId() != null ? ctx.zones.get(item.getZoneId()) : null;
        WarehouseStorageLocation loc = item.getLocationId() != null ? ctx.locations.get(item.getLocationId()) : null;
        ConsignmentRequest cr = ctx.consignmentsById.get(item.getConsignmentRequestId());
        Auction auc = ctx.auctionsByConsignmentId.get(item.getConsignmentRequestId());
        Order ord = auc != null ? ctx.ordersByAuctionId.get(auc.getId()) : null;

        List<String> blockers = new ArrayList<>();
        if (cr != null && !cr.isPhysicalCustody()) blockers.add("Chưa xác nhận lưu ký vật lý.");
        if (item.getInspectionStatus() == WarehouseEnums.InspectionStatus.QUARANTINED) blockers.add("Đang bị cách ly.");
        if (item.getInspectionStatus() == WarehouseEnums.InspectionStatus.DISCREPANCY_DETECTED) blockers.add("Có sai lệch chưa xử lý.");
        if (item.getInspectionStatus() == WarehouseEnums.InspectionStatus.REINSPECTION_REQUIRED) blockers.add("Cần tái kiểm định.");
        if (isTerminalOutboundCustody(item.getCustodyStatus())) blockers.add("Đã rời kho (" + localizeCustody(item.getCustodyStatus()) + ").");
        if (auc != null && isActiveAuction(auc)) blockers.add("Đã gắn phiên đấu giá đang hoạt động.");

        return new InventoryItemSummaryDTO(
                item.getId(),
                item.getConsignmentRequestId(),
                item.getProductId(),
                p != null ? p.getName() : item.getProductId(),
                p != null ? p.getImageUrl() : null,
                item.getSellerId(),
                ctx.sellers.getOrDefault(item.getSellerId(), item.getSellerId()),
                item.getCategoryId(),
                ctx.categories.getOrDefault(item.getCategoryId(), item.getCategoryId()),
                item.getWarehouseId(),
                wh != null ? wh.getCode() : null,
                item.getZoneId(),
                z != null ? z.getCode() : null,
                item.getLocationId(),
                loc != null ? loc.getLocationCode() : null,
                item.getExpectedQuantity(),
                item.getReceivedQuantity(),
                item.getPhysicalQuantity(),
                item.getCustodyStatus(),
                item.getInspectionStatus(),
                item.getConditionGrade(),
                item.getSerialNumber(),
                cr != null ? cr.getStatus().name() : null,
                auc != null ? auc.getId() : null,
                auc != null ? auc.getStatus().name() : null,
                ord != null ? ord.getId() : null,
                ord != null ? ord.getStatus().name() : null,
                ord != null ? ord.getPaymentStatus().name() : null,
                ord != null ? ord.getShippingStatus().name() : null,
                cr != null ? cr.getInboundTrackingNumber() : null,
                cr != null ? cr.getInboundCarrier() : null,
                blockers.isEmpty(),
                blockers,
                ctx.evidenceCounts.getOrDefault(item.getId(), 0L),
                item.getReceivedAt(),
                item.getStoredAt(),
                item.getLastVerifiedAt(),
                item.getReleasedAt(),
                item.getUpdatedAt()
        );
    }

    private EvidenceDTO toEvidenceDto(WarehouseEvidence e) {
        return new EvidenceDTO(
                e.getId(), e.getInventoryItemId(), e.getInspectionId(), e.getEvidenceType(),
                e.getFileUrl(), e.getMimeType(), e.getFileSizeBytes(),
                e.getCaption(), e.isSellerVisible(), e.getUploadedBy(), e.getUploadedAt()
        );
    }

    private ReconciliationDTO toReconciliationDto(WarehouseReconciliation r) {
        WarehouseInventoryItem item = inventoryItemRepository.findById(r.getInventoryItemId()).orElse(null);
        String prodName = item != null ? productRepository.findById(item.getProductId()).map(Product::getName).orElse(item.getProductId()) : "";
        String locCode = r.getLocationId() != null ? locationRepository.findById(r.getLocationId()).map(WarehouseStorageLocation::getLocationCode).orElse(null) : null;
        String currentLocCode = (item != null && item.getLocationId() != null)
                ? locationRepository.findById(item.getLocationId()).map(WarehouseStorageLocation::getLocationCode).orElse(null)
                : null;
        String verifier = userRepository.findById(r.getVerifiedBy()).map(this::displayName).orElse(r.getVerifiedBy());
        return new ReconciliationDTO(
                r.getId(), r.getInventoryItemId(), prodName, r.getLocationId(), locCode,
                r.getExpectedQuantity(), r.getCountedQuantity(),
                r.isLocationMatched(), r.isConditionChanged(), r.getDiscrepancyType(), r.getStatus(),
                r.getNotes(), r.getResolutionNotes(), r.getVerifiedBy(), verifier,
                r.getResolvedBy(), r.getVerifiedAt(), r.getResolvedAt(),
                item != null ? item.getPhysicalQuantity() : null,
                currentLocCode,
                item != null ? item.getCustodyStatus() : null,
                item != null ? item.getInspectionStatus() : null
        );
    }

    private boolean isTerminalOutboundCustody(WarehouseEnums.PhysicalCustodyStatus status) {
        return status == WarehouseEnums.PhysicalCustodyStatus.RELEASED
                || status == WarehouseEnums.PhysicalCustodyStatus.RETURNED_TO_SELLER;
    }

    private boolean isActiveAuction(Auction a) {
        return a.getStatus() == AuctionStatus.SCHEDULED
                || a.getStatus() == AuctionStatus.LIVE
                || a.getStatus() == AuctionStatus.SOLD;
    }

    private boolean hasUnresolvedReconciliations(String inventoryItemId, String excludeReconciliationId) {
        return highestRemainingReconciliationBlock(inventoryItemId, excludeReconciliationId) != null;
    }

    private WarehouseEnums.InspectionStatus highestRemainingReconciliationBlock(String inventoryItemId, String excludeReconciliationId) {
        List<WarehouseReconciliation> open = reconciliationRepository.findByInventoryItemIdOrderByVerifiedAtDesc(inventoryItemId).stream()
                .filter(r -> excludeReconciliationId == null || !r.getId().equals(excludeReconciliationId))
                .filter(r -> r.getStatus() == WarehouseEnums.ReconciliationStatus.DISCREPANCY_OPEN
                        || r.getStatus() == WarehouseEnums.ReconciliationStatus.REINSPECTION_REQUESTED
                        || r.getStatus() == WarehouseEnums.ReconciliationStatus.INVESTIGATION_FLAGGED)
                .toList();
        if (open.isEmpty()) return null;
        if (open.stream().anyMatch(r -> r.getStatus() == WarehouseEnums.ReconciliationStatus.INVESTIGATION_FLAGGED)) {
            return WarehouseEnums.InspectionStatus.QUARANTINED;
        }
        if (open.stream().anyMatch(r -> r.getStatus() == WarehouseEnums.ReconciliationStatus.REINSPECTION_REQUESTED)) {
            return WarehouseEnums.InspectionStatus.REINSPECTION_REQUIRED;
        }
        return WarehouseEnums.InspectionStatus.DISCREPANCY_DETECTED;
    }

    private String localizeCustody(WarehouseEnums.PhysicalCustodyStatus s) {
        return switch (s) {
            case AWAITING_INBOUND -> "Chờ nhập kho";
            case RECEIVED -> "Đã tiếp nhận";
            case STORED -> "Đang lưu kho";
            case IN_MOVEMENT -> "Đang điều chuyển";
            case OUTBOUND_PREP -> "Chuẩn bị xuất kho";
            case RELEASED -> "Đã xuất kho";
            case RETURNED -> "Hàng hoàn chờ tái kiểm định";
            case RETURNED_TO_SELLER -> "Đã xuất trả người bán";
        };
    }

    private String localizeInspection(WarehouseEnums.InspectionStatus s) {
        return switch (s) {
            case PENDING_INSPECTION -> "Chờ kiểm định";
            case INSPECTED -> "Đạt kiểm định";
            case REINSPECTION_REQUIRED -> "Cần tái kiểm định";
            case DISCREPANCY_DETECTED -> "Phát hiện sai lệch";
            case QUARANTINED -> "Đang cách ly";
        };
    }

    private String localizeInspectionType(WarehouseEnums.InspectionType t) {
        return switch (t) {
            case INTAKE -> "kiểm định tiếp nhận";
            case PERIODIC -> "kiểm định định kỳ";
            case REINSPECTION -> "tái kiểm định";
            case PRE_OUTBOUND -> "kiểm tra trước xuất kho";
            case RETURN_CHECK -> "kiểm định hàng hoàn";
        };
    }

    private String localizeInspectionOutcome(WarehouseEnums.InspectionOutcome o) {
        return switch (o) {
            case PASSED -> "Đạt kiểm định";
            case REINSPECTION_REQUIRED -> "Yêu cầu tái kiểm định";
            case DISCREPANCY_DETECTED -> "Phát hiện sai lệch";
            case QUARANTINED -> "Cách ly hiện vật";
        };
    }

    private String localizeEvidenceType(WarehouseEnums.EvidenceType e) {
        return switch (e) {
            case INBOUND_PACKAGING -> "Đóng gói khi nhận";
            case FRONT_VIEW -> "Mặt trước";
            case REAR_VIEW -> "Mặt sau";
            case SIDE_VIEW -> "Cạnh bên";
            case SERIAL_MODEL -> "Số serial / Model";
            case ACCESSORIES -> "Phụ kiện đi kèm";
            case VISIBLE_DAMAGE -> "Khuyết điểm / hư hại";
            case INSPECTION_DETAIL -> "Chi tiết kiểm định";
            case OUTBOUND_PACKAGING -> "Đóng gói xuất kho";
            case RETURN_CONDITION -> "Tình trạng hoàn hàng";
        };
    }

    private String localizeDiscrepancyType(WarehouseEnums.ReconciliationDiscrepancyType d) {
        return switch (d) {
            case NONE -> "Khớp tồn kho";
            case QUANTITY_MISMATCH -> "Sai lệch số lượng";
            case WRONG_LOCATION -> "Đặt nhầm vị trí ô kho";
            case CONDITION_CHANGE -> "Thay đổi tình trạng bảo quản";
            case MISSING_ACCESSORIES -> "Thiếu phụ kiện";
            case INVESTIGATION_REQUIRED -> "Cần điều tra chuyên sâu";
        };
    }

    private String localizeReconciliationStatus(WarehouseEnums.ReconciliationStatus s) {
        return switch (s) {
            case VERIFIED -> "Đã đối khớp";
            case DISCREPANCY_OPEN -> "Đang mở sai lệch";
            case REINSPECTION_REQUESTED -> "Chờ tái kiểm định";
            case INVESTIGATION_FLAGGED -> "Đang điều tra";
            case RESOLVED -> "Đã giải quyết";
        };
    }

    private String localizeOutboundType(WarehouseEnums.OutboundType t) {
        return switch (t) {
            case ORDER_FULFILLMENT -> "Giao đơn trúng đấu giá";
            case RETURN_TO_SELLER -> "Xuất trả người bán";
        };
    }

    private String localizeOutboundStatus(WarehouseEnums.OutboundStatus s) {
        return switch (s) {
            case PICKING -> "Đang lấy hàng";
            case PACKED -> "Đã đóng gói";
            case HANDED_OVER -> "Đang bàn giao";
            case RELEASED -> "Đã xuất kho";
            case CANCELLED -> "Đã hủy";
        };
    }

    private OutboundRecordDTO toOutboundDto(WarehouseOutboundRecord o, String prodName, Order order) {
        return new OutboundRecordDTO(
                o.getId(), o.getInventoryItemId(), prodName, o.getOutboundType(),
                o.getOrderId(),
                order != null ? order.getStatus().name() : null,
                order != null ? order.getPaymentStatus().name() : null,
                o.getShipmentId(),
                order != null ? order.getTrackingCode() : o.getHandoverReference(),
                o.getStatus(), o.getPickedBy(), o.getPackedBy(), o.getReleasedBy(),
                o.isConditionRecheckPassed(), o.getPackingEvidenceUrl(),
                o.getHandoverReference(), o.getNotes(),
                o.getPickedAt(), o.getPackedAt(), o.getReleasedAt(), o.getCreatedAt()
        );
    }

    private boolean matchesSearch(InventoryItemSummaryDTO dto, String q) {
        return (dto.productName() != null && dto.productName().toLowerCase(Locale.ROOT).contains(q))
                || (dto.locationCode() != null && dto.locationCode().toLowerCase(Locale.ROOT).contains(q))
                || (dto.sellerName() != null && dto.sellerName().toLowerCase(Locale.ROOT).contains(q))
                || (dto.serialNumber() != null && dto.serialNumber().toLowerCase(Locale.ROOT).contains(q))
                || (dto.consignmentRequestId() != null && dto.consignmentRequestId().toLowerCase(Locale.ROOT).contains(q))
                || (dto.id() != null && dto.id().toLowerCase(Locale.ROOT).contains(q));
    }

    private List<String> extractUrls(String raw) {
        String cleaned = raw.trim();
        if (cleaned.startsWith("[") && cleaned.endsWith("]")) {
            cleaned = cleaned.substring(1, cleaned.length() - 1);
        }
        List<String> out = new ArrayList<>();
        for (String part : cleaned.split(",")) {
            String u = part.trim().replace("\"", "");
            if (!u.isBlank()) out.add(u);
        }
        return out;
    }

    private String displayName(User u) {
        if (u.getFullName() != null && !u.getFullName().isBlank()) return u.getFullName();
        if (u.getName() != null && !u.getName().isBlank()) return u.getName();
        return u.getEmail();
    }

    private String blankToNull(String val) {
        return (val == null || val.isBlank()) ? null : val.trim();
    }
}
