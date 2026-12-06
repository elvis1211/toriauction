package com.nexus.modules.order.repository;

import com.nexus.modules.order.domain.ApprovedFeePolicy;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ApprovedFeePolicyRepository extends JpaRepository<ApprovedFeePolicy, String> {

    Optional<ApprovedFeePolicy> findByPolicyCode(String policyCode);

    List<ApprovedFeePolicy> findByServiceTypeAndStatus(String serviceType, String status);

    Optional<ApprovedFeePolicy> findFirstByServiceTypeAndStatusOrderByEffectiveDateDesc(String serviceType, String status);

    @org.springframework.data.jpa.repository.Query("""
            select policy from ApprovedFeePolicy policy
            where policy.status = 'ACTIVE' and policy.effectiveDate <= CURRENT_TIMESTAMP
              and (policy.expiryDate is null or policy.expiryDate > CURRENT_TIMESTAMP)
            """)
    List<ApprovedFeePolicy> findEffectivePolicies();
}
