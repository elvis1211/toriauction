package com.nexus.modules.user.repository;

import com.nexus.modules.user.domain.RefreshTokenSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public interface RefreshTokenSessionRepository extends JpaRepository<RefreshTokenSession, String> {

    Optional<RefreshTokenSession> findByTokenHash(String tokenHash);

    List<RefreshTokenSession> findByUserIdAndRevokedFalse(String userId);

    List<RefreshTokenSession> findByUserIdAndRevokedFalseOrderByCreatedAtDesc(String userId);

    Optional<RefreshTokenSession> findByIdAndUserId(String id, String userId);

    @Modifying(clearAutomatically = true)
    @Query("UPDATE RefreshTokenSession s SET s.revoked = true, s.revokedAt = :now WHERE s.familyId = :familyId")
    void revokeAllByFamilyId(@Param("familyId") String familyId, @Param("now") Instant now);

    @Modifying(clearAutomatically = true)
    @Query("UPDATE RefreshTokenSession s SET s.revoked = true, s.revokedAt = :now WHERE s.userId = :userId")
    void revokeAllByUserId(@Param("userId") String userId, @Param("now") Instant now);
}
