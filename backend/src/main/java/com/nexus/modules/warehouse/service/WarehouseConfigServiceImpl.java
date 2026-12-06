package com.nexus.modules.warehouse.service;

import com.nexus.common.exception.BusinessException;
import com.nexus.common.exception.ErrorCode;
import com.nexus.modules.catalog.domain.Category;
import com.nexus.modules.catalog.repository.CategoryRepository;
import com.nexus.modules.warehouse.domain.*;
import com.nexus.modules.warehouse.dto.WarehouseRequestDTOs.*;
import com.nexus.modules.warehouse.dto.WarehouseResponseDTOs.*;
import com.nexus.modules.warehouse.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class WarehouseConfigServiceImpl implements WarehouseConfigService {

    private final WarehouseRepository warehouseRepository;
    private final WarehouseZoneRepository zoneRepository;
    private final WarehouseStorageLocationRepository locationRepository;
    private final WarehouseInventoryItemRepository inventoryItemRepository;
    private final WarehouseAuditEventRepository auditEventRepository;
    private final CategoryRepository categoryRepository;

    public WarehouseConfigServiceImpl(
            WarehouseRepository warehouseRepository,
            WarehouseZoneRepository zoneRepository,
            WarehouseStorageLocationRepository locationRepository,
            WarehouseInventoryItemRepository inventoryItemRepository,
            WarehouseAuditEventRepository auditEventRepository,
            CategoryRepository categoryRepository
    ) {
        this.warehouseRepository = warehouseRepository;
        this.zoneRepository = zoneRepository;
        this.locationRepository = locationRepository;
        this.inventoryItemRepository = inventoryItemRepository;
        this.auditEventRepository = auditEventRepository;
        this.categoryRepository = categoryRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public List<WarehouseSummaryDTO> listWarehouses() {
        List<Warehouse> warehouses = warehouseRepository.findAllByOrderByCodeAsc();
        if (warehouses.isEmpty()) return List.of();
        List<String> whIds = warehouses.stream().map(Warehouse::getId).toList();
        Map<String, Long> zoneCounts = zoneRepository.findByWarehouseIdInOrderByCodeAsc(whIds).stream()
                .collect(Collectors.groupingBy(WarehouseZone::getWarehouseId, Collectors.counting()));
        List<WarehouseEnums.PhysicalCustodyStatus> activeStatuses = List.of(
                WarehouseEnums.PhysicalCustodyStatus.RECEIVED,
                WarehouseEnums.PhysicalCustodyStatus.STORED,
                WarehouseEnums.PhysicalCustodyStatus.IN_MOVEMENT,
                WarehouseEnums.PhysicalCustodyStatus.OUTBOUND_PREP,
                WarehouseEnums.PhysicalCustodyStatus.RETURNED
        );
        List<WarehouseSummaryDTO> result = new ArrayList<>();
        for (Warehouse w : warehouses) {
            long locCount = locationRepository.countByWarehouseId(w.getId());
            long unavailCount = locationRepository.countByWarehouseIdAndStatus(w.getId(), WarehouseEnums.StorageLocationStatus.UNAVAILABLE);
            long totalCap = locationRepository.sumUsableCapacityByWarehouseId(w.getId());
            long occupiedCap = locationRepository.sumOccupancyByWarehouseId(w.getId());
            long activeItems = inventoryItemRepository.countByWarehouseIdAndCustodyStatusIn(w.getId(), activeStatuses);
            result.add(new WarehouseSummaryDTO(
                    w.getId(),
                    w.getCode(),
                    w.getName(),
                    w.getDescription(),
                    w.getSyntheticRegionLabel(),
                    w.getStatus(),
                    zoneCounts.getOrDefault(w.getId(), 0L),
                    locCount,
                    totalCap,
                    occupiedCap,
                    activeItems,
                    w.getCreatedAt(),
                    w.getUpdatedAt(),
                    unavailCount
            ));
        }
        return result;
    }

    @Override
    @Transactional
    public WarehouseSummaryDTO createWarehouse(String adminUserId, WarehouseCreateRequest req) {
        String code = normalizeCode(req.code(), "Mã kho");
        if (warehouseRepository.existsByCodeIgnoreCase(code)) {
            throw new BusinessException(ErrorCode.CONFLICT, "Mã kho '" + code + "' đã tồn tại.");
        }
        Warehouse warehouse = new Warehouse();
        warehouse.setCode(code);
        warehouse.setName(req.name().trim());
        warehouse.setDescription(req.description() != null ? req.description().trim() : null);
        warehouse.setSyntheticRegionLabel(req.syntheticRegionLabel() != null ? req.syntheticRegionLabel().trim() : null);
        warehouse.setStatus(WarehouseEnums.WarehouseStatus.ACTIVE);
        warehouse.setCreatedBy(adminUserId);
        Warehouse saved = warehouseRepository.save(warehouse);

        auditEventRepository.save(WarehouseAuditEvent.of(
                saved.getId(), null, adminUserId, "ADMIN",
                "WAREHOUSE_CREATED",
                "Tạo mới kho " + saved.getCode() + " - " + saved.getName(),
                null
        ));

        return new WarehouseSummaryDTO(
                saved.getId(), saved.getCode(), saved.getName(), saved.getDescription(),
                saved.getSyntheticRegionLabel(), saved.getStatus(),
                0, 0, 0, 0, 0, saved.getCreatedAt(), saved.getUpdatedAt()
        );
    }

    @Override
    @Transactional
    public WarehouseSummaryDTO updateWarehouse(String adminUserId, String warehouseId, WarehouseUpdateRequest req) {
        Warehouse warehouse = warehouseRepository.findById(warehouseId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy kho hàng."));

        if (req.status() != null && req.status() != WarehouseEnums.WarehouseStatus.ACTIVE) {
            long occupied = locationRepository.countByWarehouseIdAndCurrentOccupancyGreaterThan(warehouseId, 0);
            if (occupied > 0) {
                throw new BusinessException(
                        ErrorCode.CONFLICT,
                        "Không thể ngưng hoạt động hoặc bảo trì kho khi vẫn còn " + occupied + " ô lưu trữ đang chứa hiện vật."
                );
            }
            warehouse.setStatus(req.status());
        } else if (req.status() == WarehouseEnums.WarehouseStatus.ACTIVE) {
            warehouse.setStatus(WarehouseEnums.WarehouseStatus.ACTIVE);
        }

        if (req.name() != null && !req.name().isBlank()) {
            warehouse.setName(req.name().trim());
        }
        if (req.description() != null) {
            warehouse.setDescription(req.description().trim());
        }
        if (req.syntheticRegionLabel() != null) {
            warehouse.setSyntheticRegionLabel(req.syntheticRegionLabel().trim());
        }

        Warehouse saved = warehouseRepository.save(warehouse);
        auditEventRepository.save(WarehouseAuditEvent.of(
                saved.getId(), null, adminUserId, "ADMIN",
                "WAREHOUSE_UPDATED",
                "Cập nhật cấu hình kho " + saved.getCode() + " (Trạng thái: " + localizeWarehouseStatus(saved.getStatus()) + ")",
                null
        ));

        return listWarehouses().stream()
                .filter(w -> w.id().equals(saved.getId()))
                .findFirst()
                .orElseThrow();
    }

    @Override
    @Transactional
    public WarehouseZoneDTO createZone(String adminUserId, String warehouseId, ZoneCreateRequest req) {
        Warehouse warehouse = warehouseRepository.findById(warehouseId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy kho hàng."));
        String code = normalizeCode(req.code(), "Mã khu vực");
        if (zoneRepository.existsByWarehouseIdAndCodeIgnoreCase(warehouseId, code)) {
            throw new BusinessException(ErrorCode.CONFLICT, "Mã khu vực '" + code + "' đã tồn tại trong kho " + warehouse.getCode() + ".");
        }
        Set<String> validCatIds = validateCategoryIds(req.allowedCategoryIds());

        WarehouseZone zone = new WarehouseZone();
        zone.setWarehouseId(warehouseId);
        zone.setCode(code);
        zone.setName(req.name().trim());
        zone.setStorageType(req.storageType());
        zone.setMaxCapacity(req.maxCapacity());
        zone.setActive(true);
        zone.setDescription(req.description() != null ? req.description().trim() : null);
        zone.setAllowedCategoryIds(validCatIds);
        WarehouseZone saved = zoneRepository.save(zone);

        auditEventRepository.save(WarehouseAuditEvent.of(
                warehouseId, null, adminUserId, "ADMIN",
                "ZONE_CREATED",
                "Tạo khu vực " + saved.getCode() + " (" + saved.getName() + ") trong kho " + warehouse.getCode(),
                "storageType=" + saved.getStorageType() + ", categories=" + validCatIds
        ));

        return toZoneDto(saved, List.of());
    }

    @Override
    @Transactional
    public WarehouseZoneDTO updateZone(String adminUserId, String zoneId, ZoneUpdateRequest req) {
        WarehouseZone zone = zoneRepository.findById(zoneId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy khu vực kho."));

        if (Boolean.FALSE.equals(req.active())) {
            long occupied = locationRepository.countByZoneIdAndCurrentOccupancyGreaterThan(zoneId, 0);
            if (occupied > 0) {
                throw new BusinessException(
                        ErrorCode.CONFLICT,
                        "Không thể vô hiệu hóa khu vực khi vẫn còn " + occupied + " ô đang chứa hiện vật."
                );
            }
            zone.setActive(false);
        } else if (Boolean.TRUE.equals(req.active())) {
            zone.setActive(true);
        }

        if (req.name() != null && !req.name().isBlank()) zone.setName(req.name().trim());
        if (req.storageType() != null) zone.setStorageType(req.storageType());
        if (req.maxCapacity() != null) {
            long usableCellCap = locationRepository.sumUsableCapacityByZoneId(zoneId);
            if (req.maxCapacity() < usableCellCap) {
                throw new BusinessException(
                        ErrorCode.CONFLICT,
                        "Không thể giảm sức chứa tối đa của khu vực (" + req.maxCapacity()
                                + ") xuống thấp hơn tổng sức chứa các ô đang hoạt động (" + usableCellCap + ")."
                );
            }
            zone.setMaxCapacity(req.maxCapacity());
        }
        if (req.description() != null) zone.setDescription(req.description().trim());
        if (req.allowedCategoryIds() != null) {
            zone.setAllowedCategoryIds(validateCategoryIds(req.allowedCategoryIds()));
        }

        WarehouseZone saved = zoneRepository.save(zone);
        auditEventRepository.save(WarehouseAuditEvent.of(
                saved.getWarehouseId(), null, adminUserId, "ADMIN",
                "ZONE_UPDATED",
                "Cập nhật khu vực " + saved.getCode() + " (" + (saved.isActive() ? "Đang hoạt động" : "Ngưng hoạt động") + ")",
                null
        ));

        List<WarehouseStorageLocation> locs = locationRepository.findByZoneIdOrderByLocationCodeAsc(zoneId);
        return toZoneDto(saved, locs);
    }

    @Override
    @Transactional
    public StorageLocationDTO createLocation(String adminUserId, String zoneId, LocationCreateRequest req) {
        WarehouseZone zone = zoneRepository.findById(zoneId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy khu vực kho."));
        Warehouse warehouse = warehouseRepository.findById(zone.getWarehouseId())
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy kho hàng."));

        String rack = normalizeCode(req.rackCode(), "Mã kệ");
        String shelf = normalizeCode(req.shelfCode(), "Mã tầng");
        String cell = normalizeCode(req.cellCode(), "Mã ô");
        String locationCode = warehouse.getCode() + "-" + zone.getCode() + "-" + rack + "-" + shelf + "-" + cell;

        if (locationRepository.existsByLocationCodeIgnoreCase(locationCode)) {
            throw new BusinessException(ErrorCode.CONFLICT, "Mã vị trí '" + locationCode + "' đã tồn tại.");
        }
        long existingZoneCap = locationRepository.sumUsableCapacityByZoneId(zone.getId());
        if (existingZoneCap + req.capacity() > zone.getMaxCapacity()) {
            throw new BusinessException(
                    ErrorCode.CONFLICT,
                    "Tổng sức chứa các ô trong khu vực " + zone.getCode() + " (" + (existingZoneCap + req.capacity())
                            + ") vượt quá giới hạn tối đa của khu vực (" + zone.getMaxCapacity() + ")."
            );
        }

        WarehouseStorageLocation loc = new WarehouseStorageLocation();
        loc.setWarehouseId(warehouse.getId());
        loc.setZoneId(zone.getId());
        loc.setLocationCode(locationCode);
        loc.setRackCode(rack);
        loc.setShelfCode(shelf);
        loc.setCellCode(cell);
        loc.setLocationType(req.locationType() != null ? req.locationType() : zone.getStorageType());
        loc.setCapacity(req.capacity());
        loc.setCurrentOccupancy(0);
        loc.setStatus(WarehouseEnums.StorageLocationStatus.AVAILABLE);
        loc.setNotes(req.notes() != null ? req.notes().trim() : null);

        WarehouseStorageLocation saved = locationRepository.save(loc);
        auditEventRepository.save(WarehouseAuditEvent.of(
                warehouse.getId(), null, adminUserId, "ADMIN",
                "LOCATION_CREATED",
                "Tạo ô lưu trữ " + saved.getLocationCode() + " (sức chứa " + saved.getCapacity() + ")",
                null
        ));

        return toLocationDto(saved, zone);
    }

    @Override
    @Transactional
    public List<StorageLocationDTO> createLocationsBatch(String adminUserId, String zoneId, LocationBatchCreateRequest req) {
        WarehouseZone zone = zoneRepository.findById(zoneId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy khu vực kho."));
        Warehouse warehouse = warehouseRepository.findById(zone.getWarehouseId())
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy kho hàng."));

        String rack = normalizeCode(req.rackCode(), "Mã kệ");
        long batchAddedCapacity = (long) req.shelfCount() * req.cellsPerShelf() * req.capacityPerCell();
        long existingZoneCap = locationRepository.sumUsableCapacityByZoneId(zone.getId());
        if (existingZoneCap + batchAddedCapacity > zone.getMaxCapacity()) {
            throw new BusinessException(
                    ErrorCode.CONFLICT,
                    "Tổng sức chứa sau khi tạo lô (" + (existingZoneCap + batchAddedCapacity)
                            + ") vượt quá sức chứa tối đa của khu vực " + zone.getCode() + " (" + zone.getMaxCapacity() + ")."
            );
        }
        List<StorageLocationDTO> created = new ArrayList<>();
        for (int s = 1; s <= req.shelfCount(); s++) {
            String shelf = String.format("S%02d", s);
            for (int c = 1; c <= req.cellsPerShelf(); c++) {
                String cell = String.format("C%02d", c);
                String locationCode = warehouse.getCode() + "-" + zone.getCode() + "-" + rack + "-" + shelf + "-" + cell;
                if (locationRepository.existsByLocationCodeIgnoreCase(locationCode)) {
                    throw new BusinessException(ErrorCode.CONFLICT, "Mã vị trí '" + locationCode + "' đã tồn tại. Đã hủy tạo hàng loạt.");
                }
                WarehouseStorageLocation loc = new WarehouseStorageLocation();
                loc.setWarehouseId(warehouse.getId());
                loc.setZoneId(zone.getId());
                loc.setLocationCode(locationCode);
                loc.setRackCode(rack);
                loc.setShelfCode(shelf);
                loc.setCellCode(cell);
                loc.setLocationType(req.locationType() != null ? req.locationType() : zone.getStorageType());
                loc.setCapacity(req.capacityPerCell());
                loc.setCurrentOccupancy(0);
                loc.setStatus(WarehouseEnums.StorageLocationStatus.AVAILABLE);
                created.add(toLocationDto(locationRepository.save(loc), zone));
            }
        }

        auditEventRepository.save(WarehouseAuditEvent.of(
                warehouse.getId(), null, adminUserId, "ADMIN",
                "LOCATIONS_BATCH_CREATED",
                "Tạo hàng loạt " + created.size() + " ô lưu trữ tại kệ " + rack + " khu vực " + zone.getCode(),
                null
        ));
        return created;
    }

    @Override
    @Transactional
    public StorageLocationDTO updateLocationStatus(String adminUserId, String locationId, LocationStatusUpdateRequest req) {
        WarehouseStorageLocation loc = locationRepository.findByIdForUpdate(locationId)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy ô lưu trữ."));
        WarehouseZone zone = zoneRepository.findById(loc.getZoneId())
                .orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy khu vực kho."));

        int nextCapacity = req.capacity() != null ? req.capacity() : loc.getCapacity();
        if (nextCapacity < loc.getCurrentOccupancy()) {
            throw new BusinessException(
                    ErrorCode.CONFLICT,
                    "Không thể giảm sức chứa ô " + loc.getLocationCode() + " xuống " + nextCapacity
                            + " khi đang lưu trữ " + loc.getCurrentOccupancy() + " hiện vật."
            );
        }
        if (req.status() != WarehouseEnums.StorageLocationStatus.UNAVAILABLE) {
            long usableOtherCap = locationRepository.sumUsableCapacityByZoneId(zone.getId())
                    - (loc.getStatus() == WarehouseEnums.StorageLocationStatus.UNAVAILABLE ? 0L : loc.getCapacity());
            if (usableOtherCap + nextCapacity > zone.getMaxCapacity()) {
                throw new BusinessException(
                        ErrorCode.CONFLICT,
                        "Tổng sức chứa các ô khả dụng trong khu vực " + zone.getCode() + " vượt quá giới hạn tối đa (" + zone.getMaxCapacity() + ")."
                );
            }
        }
        if (req.status() == WarehouseEnums.StorageLocationStatus.UNAVAILABLE && loc.getCurrentOccupancy() > 0) {
            throw new BusinessException(
                    ErrorCode.CONFLICT,
                    "Không thể khóa/ngưng sử dụng ô " + loc.getLocationCode() + " khi đang chứa " + loc.getCurrentOccupancy() + " hiện vật."
            );
        }
        if (req.status() == WarehouseEnums.StorageLocationStatus.OCCUPIED && loc.getCurrentOccupancy() == 0) {
            throw new BusinessException(
                    ErrorCode.INVALID_REQUEST_PAYLOAD,
                    "Không thể đặt trạng thái Đã đầy thủ công cho ô trống."
            );
        }
        if (req.status() == WarehouseEnums.StorageLocationStatus.AVAILABLE && loc.getCurrentOccupancy() >= nextCapacity) {
            throw new BusinessException(
                    ErrorCode.CONFLICT,
                    "Ô " + loc.getLocationCode() + " đã đạt sức chứa tối đa (" + nextCapacity + "), không thể đặt Sẵn sàng."
            );
        }

        loc.setCapacity(nextCapacity);
        loc.setStatus(req.status());
        if (req.notes() != null) {
            loc.setNotes(req.notes().trim());
        }
        WarehouseStorageLocation saved = locationRepository.save(loc);
        auditEventRepository.save(WarehouseAuditEvent.of(
                saved.getWarehouseId(), null, adminUserId, "ADMIN",
                "LOCATION_STATUS_UPDATED",
                "Cập nhật trạng thái ô " + saved.getLocationCode() + " thành " + localizeLocationStatus(saved.getStatus())
                        + " (sức chứa " + saved.getCapacity() + ")",
                saved.getNotes()
        ));
        return toLocationDto(saved, zone);
    }

    private String localizeWarehouseStatus(WarehouseEnums.WarehouseStatus status) {
        return switch (status) {
            case ACTIVE -> "Đang hoạt động";
            case INACTIVE -> "Ngưng hoạt động";
            case MAINTENANCE -> "Đang bảo trì";
        };
    }

    private String localizeLocationStatus(WarehouseEnums.StorageLocationStatus status) {
        return switch (status) {
            case AVAILABLE -> "Còn trống";
            case RESERVED -> "Đã giữ chỗ";
            case OCCUPIED -> "Đã đầy";
            case UNAVAILABLE -> "Tạm khóa";
        };
    }

    private Set<String> validateCategoryIds(Set<String> categoryIds) {
        if (categoryIds == null || categoryIds.isEmpty()) return new HashSet<>();
        List<Category> found = categoryRepository.findAllById(categoryIds);
        if (found.size() != categoryIds.size()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, "Một hoặc nhiều mã danh mục sản phẩm không tồn tại.");
        }
        return new HashSet<>(categoryIds);
    }

    private String normalizeCode(String raw, String fieldLabel) {
        if (raw == null || raw.isBlank()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, fieldLabel + " không được để trống.");
        }
        String normalized = raw.trim().toUpperCase(Locale.ROOT).replaceAll("[^A-Z0-9_]", "");
        if (normalized.isEmpty()) {
            throw new BusinessException(ErrorCode.INVALID_REQUEST_PAYLOAD, fieldLabel + " chỉ chấp nhận ký tự chữ, số và dấu gạch dưới.");
        }
        return normalized;
    }

    private WarehouseZoneDTO toZoneDto(WarehouseZone zone, List<WarehouseStorageLocation> locs) {
        Map<String, String> catNames = categoryRepository.findAllById(zone.getAllowedCategoryIds()).stream()
                .collect(Collectors.toMap(Category::getId, Category::getName));
        List<String> names = zone.getAllowedCategoryIds().stream()
                .map(id -> catNames.getOrDefault(id, id))
                .sorted()
                .toList();
        long totalCap = locs.stream()
                .filter(l -> l.getStatus() != WarehouseEnums.StorageLocationStatus.UNAVAILABLE)
                .mapToLong(WarehouseStorageLocation::getCapacity)
                .sum();
        long occ = locs.stream().mapToLong(WarehouseStorageLocation::getCurrentOccupancy).sum();
        long avail = locs.stream()
                .filter(l -> l.getStatus() == WarehouseEnums.StorageLocationStatus.AVAILABLE && l.getCurrentOccupancy() < l.getCapacity())
                .count();
        List<StorageLocationDTO> locDtos = locs.stream().map(l -> toLocationDto(l, zone)).toList();
        return new WarehouseZoneDTO(
                zone.getId(), zone.getWarehouseId(), zone.getCode(), zone.getName(),
                zone.getStorageType(), zone.getMaxCapacity(), zone.isActive(), zone.getDescription(),
                zone.getAllowedCategoryIds(), names, totalCap, occ, avail, locDtos
        );
    }

    private StorageLocationDTO toLocationDto(WarehouseStorageLocation loc, WarehouseZone zone) {
        return new StorageLocationDTO(
                loc.getId(), loc.getWarehouseId(), loc.getZoneId(),
                zone.getCode(), zone.getName(),
                loc.getLocationCode(), loc.getRackCode(), loc.getShelfCode(), loc.getCellCode(),
                loc.getLocationType(), loc.getCapacity(), loc.getCurrentOccupancy(),
                loc.getRemainingCapacity(), loc.getStatus(), loc.getLastVerifiedAt(),
                loc.getNotes(), List.of()
        );
    }
}
