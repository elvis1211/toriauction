package com.nexus.modules.policy.repository;

import com.nexus.modules.policy.domain.PolicyVersion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public interface PolicyVersionRepository extends JpaRepository<PolicyVersion, String> {
    List<PolicyVersion> findByPolicyIdOrderByCreatedAtDesc(String policyId);

    Optional<PolicyVersion> findByPolicyIdAndVersionTag(String policyId, String versionTag);

    @Query("SELECT pv FROM PolicyVersion pv WHERE pv.policyDocument.policyCode = :policyCode AND pv.status = 'APPROVED' AND pv.id NOT IN ('pv-01', 'pv-02', 'pv-03', 'pv-04', 'pv-05', 'pv-06', 'pv-07', 'pv-08', 'pv-09', 'pv-10', 'pv-11', 'pv-12') AND (pv.draftedBy IS NULL OR pv.publishedAt IS NOT NULL) AND pv.approvedBy IS NOT NULL AND pv.effectiveDate <= :now ORDER BY pv.effectiveDate DESC, pv.id DESC")
    List<PolicyVersion> findActiveApprovedByPolicyCode(@Param("policyCode") String policyCode, @Param("now") Instant now);

    default Optional<PolicyVersion> findLatestApprovedByPolicyCode(String policyCode) {
        List<PolicyVersion> list = findActiveApprovedByPolicyCode(policyCode, Instant.now());
        return list.isEmpty() ? Optional.empty() : Optional.of(list.get(0));
    }
}
