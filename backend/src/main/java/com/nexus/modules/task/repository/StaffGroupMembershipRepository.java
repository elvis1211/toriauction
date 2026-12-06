package com.nexus.modules.task.repository;

import com.nexus.modules.task.domain.StaffGroup;
import com.nexus.modules.task.domain.StaffGroupMembership;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StaffGroupMembershipRepository extends JpaRepository<StaffGroupMembership, String> {

    List<StaffGroupMembership> findByUserId(String userId);

    boolean existsByUserIdAndGroupCode(String userId, StaffGroup groupCode);
}
