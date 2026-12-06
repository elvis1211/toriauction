package com.nexus.modules.user.repository;

import com.nexus.modules.user.domain.IdentityProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface IdentityProfileRepository extends JpaRepository<IdentityProfile, String> {

    Optional<IdentityProfile> findByUserId(String userId);

    boolean existsByUserIdAndStatus(String userId, String status);
}
