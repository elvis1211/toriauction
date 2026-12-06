package com.nexus.modules.auction.repository;

import com.nexus.modules.auction.domain.ReputationLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ReputationLogRepository extends JpaRepository<ReputationLog, String> {

    List<ReputationLog> findByUserIdOrderByCreatedAtDesc(String userId);

    boolean existsByUserIdAndReasonAndReferenceId(String userId, String reason, String referenceId);
}
