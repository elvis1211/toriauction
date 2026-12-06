package com.nexus.modules.consignment.dto;

import com.nexus.modules.consignment.domain.ConsignmentServiceType;
import com.nexus.modules.consignment.domain.ConsignmentStatus;
import java.util.List;

public class SchedulingEligibilityDTO {

    private String consignmentRequestId;
    private ConsignmentServiceType serviceType;
    private ConsignmentStatus status;
    private boolean eligible;
    private boolean physicalCustody;
    private String feePolicyStatus;
    private List<String> blockers;

    public SchedulingEligibilityDTO() {}

    public SchedulingEligibilityDTO(String consignmentRequestId, ConsignmentServiceType serviceType,
                                  ConsignmentStatus status, boolean eligible, boolean physicalCustody,
                                  String feePolicyStatus, List<String> blockers) {
        this.consignmentRequestId = consignmentRequestId;
        this.serviceType = serviceType;
        this.status = status;
        this.eligible = eligible;
        this.physicalCustody = physicalCustody;
        this.feePolicyStatus = feePolicyStatus;
        this.blockers = blockers;
    }

    public String getConsignmentRequestId() { return consignmentRequestId; }
    public void setConsignmentRequestId(String consignmentRequestId) { this.consignmentRequestId = consignmentRequestId; }

    public ConsignmentServiceType getServiceType() { return serviceType; }
    public void setServiceType(ConsignmentServiceType serviceType) { this.serviceType = serviceType; }

    public ConsignmentStatus getStatus() { return status; }
    public void setStatus(ConsignmentStatus status) { this.status = status; }

    public boolean isEligible() { return eligible; }
    public void setEligible(boolean eligible) { this.eligible = eligible; }

    public boolean isPhysicalCustody() { return physicalCustody; }
    public void setPhysicalCustody(boolean physicalCustody) { this.physicalCustody = physicalCustody; }

    public String getFeePolicyStatus() { return feePolicyStatus; }
    public void setFeePolicyStatus(String feePolicyStatus) { this.feePolicyStatus = feePolicyStatus; }

    public List<String> getBlockers() { return blockers; }
    public void setBlockers(List<String> blockers) { this.blockers = blockers; }
}
