package com.nexus.modules.user.repository;

import com.nexus.modules.user.domain.UserActionPermission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserActionPermissionRepository extends JpaRepository<UserActionPermission, String> {

    List<UserActionPermission> findByUserId(String userId);

    Optional<UserActionPermission> findByUserIdAndPermissionCode(String userId, String permissionCode);

    boolean existsByUserIdAndPermissionCodeAndIsRevokedFalse(String userId, String permissionCode);
}
