package com.nexus.modules.user.repository;

import com.nexus.modules.user.domain.AuthAuditEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AuthAuditEventRepository extends JpaRepository<AuthAuditEvent, String> {

    List<AuthAuditEvent> findByUserIdOrderByCreatedAtDesc(String userId);

    List<AuthAuditEvent> findTop20ByUserIdOrEmailOrderByCreatedAtDesc(String userId, String email);

    List<AuthAuditEvent> findByEmailOrderByCreatedAtDesc(String email);
}
