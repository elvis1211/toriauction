package com.nexus.modules.warehouse.service;

import com.nexus.modules.consignment.domain.ConsignmentRequest;
import com.nexus.modules.consignment.domain.WarehouseReceipt;
import com.nexus.modules.order.domain.Order;
import com.nexus.modules.order.domain.ReturnRequest;

import java.util.List;

/**
 * Decoupled lifecycle integration hook called by Consignment, Return, and Shipping services.
 */
public interface WarehouseLifecycleHook {

    /**
     * Synchronizes a newly created WarehouseReceipt into the canonical WMS inventory item,
     * intake inspection, evidence records, and audit trail.
     */
    void onConsignmentReceiptRecorded(ConsignmentRequest consignmentRequest, WarehouseReceipt receipt, String staffUserId);

    /**
     * Returns additional WMS-level blockers (e.g. QUARANTINED, DISCREPANCY_DETECTED, RELEASED)
     * that must prevent Auction Staff from scheduling a PREMIUM consignment.
     */
    List<String> getSchedulingBlockers(String consignmentRequestId);

    /**
     * Records buyer return intake for a PREMIUM_AUCTION order when OPERATIONS confirms return receipt.
     */
    void onBuyerReturnReceived(Order order, ReturnRequest returnRequest, String staffUserId);

    /**
     * Verifies that a PREMIUM_AUCTION order's physical warehouse item is not quarantined,
     * discrepant, or already released to another shipment before creating a shipping label.
     */
    void validatePremiumOrderReadyForShipping(Order order);
}
