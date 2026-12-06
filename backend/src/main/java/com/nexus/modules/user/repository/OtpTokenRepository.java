package com.nexus.modules.user.repository;

import com.nexus.modules.user.domain.OtpToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface OtpTokenRepository extends JpaRepository<OtpToken, String> {

    @Query("SELECT o FROM OtpToken o WHERE o.userId = :userId AND o.tokenType = :tokenType AND o.used = false ORDER BY o.createdAt DESC LIMIT 1")
    Optional<OtpToken> findLatestActiveOtp(@Param("userId") String userId, @Param("tokenType") String tokenType);

    Optional<OtpToken> findTopByUserIdAndTokenTypeOrderByCreatedAtDesc(String userId, String tokenType);
}
