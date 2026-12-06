package com.nexus.modules.task.repository;

import com.nexus.modules.task.domain.StaffGroup;
import com.nexus.modules.task.domain.StaffTask;
import com.nexus.modules.task.domain.StaffTaskStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public interface StaffTaskRepository extends JpaRepository<StaffTask, String> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM StaffTask t WHERE t.id = :id")
    Optional<StaffTask> findByIdForUpdate(@Param("id") String id);

    Page<StaffTask> findByPermissionGroupAndStatusOrderByPriorityDescCreatedAtAsc(
            StaffGroup permissionGroup,
            StaffTaskStatus status,
            Pageable pageable
    );

    List<StaffTask> findByPermissionGroupOrderByPriorityDescCreatedAtDesc(StaffGroup permissionGroup);

    List<StaffTask> findByAssignedToAndStatus(String assignedTo, StaffTaskStatus status);

    long countByAssignedToAndStatus(String assignedTo, StaffTaskStatus status);

    @Query("SELECT t FROM StaffTask t WHERE t.status = 'IN_PROGRESS' AND t.leaseExpiresAt < :now")
    List<StaffTask> findExpiredTasks(@Param("now") Instant now);

    Optional<StaffTask> findByResourceIdAndStatus(String resourceId, StaffTaskStatus status);

    List<StaffTask> findByResourceId(String resourceId);
}
