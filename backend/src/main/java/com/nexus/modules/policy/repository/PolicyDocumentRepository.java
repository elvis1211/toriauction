package com.nexus.modules.policy.repository;

import com.nexus.modules.policy.domain.PolicyDocument;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PolicyDocumentRepository extends JpaRepository<PolicyDocument, String> {
    Optional<PolicyDocument> findByPolicyCode(String policyCode);
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select d from PolicyDocument d where d.policyCode = :code")
    Optional<PolicyDocument> lockByCode(String code);

    boolean existsByPolicyCode(String policyCode);
}
