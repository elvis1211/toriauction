package com.nexus.modules.consignment.repository;

import com.nexus.modules.consignment.domain.AppraisalProposal;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AppraisalProposalRepository extends JpaRepository<AppraisalProposal, String> {
    List<AppraisalProposal> findByConsignmentRequestIdOrderByVersionNumberDesc(String consignmentRequestId);
    Optional<AppraisalProposal> findTopByConsignmentRequestIdOrderByVersionNumberDesc(String consignmentRequestId);
    Optional<AppraisalProposal> findByConsignmentRequestIdAndVersionNumber(String consignmentRequestId, int versionNumber);
}
