package com.nexus.modules.consignment.service;

import com.nexus.modules.consignment.dto.*;
import java.math.BigDecimal;
import java.util.List;

public interface ConsignmentService {

    ConsignmentResponseDTO createConsignmentRequest(String sellerId, String productId, ConsignmentCreateRequest req);

    List<ConsignmentResponseDTO> getSellerConsignmentRequests(String sellerId);

    ConsignmentResponseDTO getConsignmentRequestById(String id, String actorId, boolean isStaff);

    List<ConsignmentResponseDTO> getAllConsignmentRequestsForStaff();

    ProposalResponseDTO createAppraisalProposal(String staffUserId, String consignmentRequestId, ProposalCreateRequest req);

    List<ProposalResponseDTO> getProposalsByRequestId(String consignmentRequestId);

    ConsignmentResponseDTO respondToProposal(String sellerId, String consignmentRequestId, String proposalId, boolean accept, String feedback);

    ConsignmentResponseDTO registerInboundShipment(String sellerId, String consignmentRequestId, InboundShipmentRequest req);

    WarehouseReceiptResponseDTO createWarehouseReceipt(String staffUserId, String consignmentRequestId, WarehouseReceiptCreateRequest req);

    WarehouseReceiptResponseDTO getWarehouseReceipt(String consignmentRequestId);

    ConsignmentResponseDTO updatePremiumContent(String staffUserId, String consignmentRequestId, PremiumContentRequest req);

    SchedulingEligibilityDTO checkSchedulingEligibility(String consignmentRequestId);

    ConsignmentResponseDTO recordServiceFeePayment(String staffUserId, String consignmentRequestId, BigDecimal amount, String referenceNote, boolean isTestFixture);
}
