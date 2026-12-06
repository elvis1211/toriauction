package com.nexus.modules.product.repository;

import com.nexus.modules.product.domain.Product;
import com.nexus.modules.product.domain.ProductKind;
import com.nexus.modules.product.domain.ProductModeration;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProductRepository extends JpaRepository<Product, String> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Product p WHERE p.id = :id")
    Optional<Product> findByIdForUpdate(@Param("id") String id);

    List<Product> findBySellerIdAndKindOrderByCreatedAtDesc(String sellerId, ProductKind kind);

    List<Product> findBySellerIdOrderByCreatedAtDesc(String sellerId);

    Page<Product> findByModerationAndPausedFalseOrderByCreatedAtDesc(ProductModeration moderation, Pageable pageable);

    Page<Product> findByCategoryIdAndModerationAndPausedFalseOrderByCreatedAtDesc(
            String categoryId,
            ProductModeration moderation,
            Pageable pageable
    );

    long countByCategoryIdAndModerationAndPausedFalse(String categoryId, ProductModeration moderation);

    boolean existsBySerial(String serial);

    Optional<Product> findBySerial(String serial);
}
