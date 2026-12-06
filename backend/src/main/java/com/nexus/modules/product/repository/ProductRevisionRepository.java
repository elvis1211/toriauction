package com.nexus.modules.product.repository;

import com.nexus.modules.product.domain.ProductRevision;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProductRevisionRepository extends JpaRepository<ProductRevision, String> {

    List<ProductRevision> findByProductIdOrderByVersionNumberDesc(String productId);

    Optional<ProductRevision> findTopByProductIdOrderByVersionNumberDesc(String productId);

    Optional<ProductRevision> findByProductIdAndStatus(String productId, String status);
}
