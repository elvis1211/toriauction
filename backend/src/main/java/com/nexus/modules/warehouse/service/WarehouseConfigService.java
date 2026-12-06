package com.nexus.modules.warehouse.service;

import com.nexus.modules.warehouse.dto.WarehouseRequestDTOs.*;
import com.nexus.modules.warehouse.dto.WarehouseResponseDTOs.*;

import java.util.List;

public interface WarehouseConfigService {

    List<WarehouseSummaryDTO> listWarehouses();

    WarehouseSummaryDTO createWarehouse(String adminUserId, WarehouseCreateRequest req);

    WarehouseSummaryDTO updateWarehouse(String adminUserId, String warehouseId, WarehouseUpdateRequest req);

    WarehouseZoneDTO createZone(String adminUserId, String warehouseId, ZoneCreateRequest req);

    WarehouseZoneDTO updateZone(String adminUserId, String zoneId, ZoneUpdateRequest req);

    StorageLocationDTO createLocation(String adminUserId, String zoneId, LocationCreateRequest req);

    List<StorageLocationDTO> createLocationsBatch(String adminUserId, String zoneId, LocationBatchCreateRequest req);

    StorageLocationDTO updateLocationStatus(String adminUserId, String locationId, LocationStatusUpdateRequest req);
}
