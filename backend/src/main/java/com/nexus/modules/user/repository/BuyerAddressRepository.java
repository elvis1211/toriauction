package com.nexus.modules.user.repository;

import com.nexus.modules.user.domain.BuyerAddress;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BuyerAddressRepository extends JpaRepository<BuyerAddress, String> {

    List<BuyerAddress> findByUserIdOrderByIsDefaultDescCreatedAtDesc(String userId);

    Optional<BuyerAddress> findByIdAndUserId(String id, String userId);

    long countByUserId(String userId);
}
