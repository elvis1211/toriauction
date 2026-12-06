package com.nexus.modules.policy.repository;

import com.nexus.modules.policy.domain.UserPolicyAcceptance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserPolicyAcceptanceRepository extends JpaRepository<UserPolicyAcceptance, String> {
    Optional<UserPolicyAcceptance> findFirstByUserIdAndPolicyVersionId(String userId, String policyVersionId);

    List<UserPolicyAcceptance> findByUserId(String userId);

    Optional<UserPolicyAcceptance> findTopByUserIdAndPolicyCodeOrderByAcceptedAtDesc(String userId, String policyCode);

    boolean existsByUserIdAndPolicyCode(String userId, String policyCode);

    boolean existsByUserIdAndPolicyCodeAndVersionTag(String userId, String policyCode, String versionTag);
}
