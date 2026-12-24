package com.securefilewiper.repository;

import com.securefilewiper.model.FileOperation;
import com.securefilewiper.model.enums.OperationStatus;
import com.securefilewiper.model.enums.OperationType;
import com.securefilewiper.model.enums.StorageScope;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface FileOperationRepository extends JpaRepository<FileOperation, Long> {

    Optional<FileOperation> findByOperationUuidAndUserId(String operationUuid, Long userId);

    Optional<FileOperation> findByIdAndUserId(Long id, Long userId);

    Page<FileOperation> findByUserId(Long userId, Pageable pageable);

    List<FileOperation> findTop10ByUserIdOrderByCreatedAtDesc(Long userId);

    Page<FileOperation> findByUserIdAndStorageScopeAndTempFileDeletedFalse(
            Long userId, StorageScope storageScope, Pageable pageable);

    long countByUserIdAndOperationType(Long userId, OperationType operationType);

    long countByUserIdAndOperationTypeIn(Long userId, List<OperationType> types);

    long countByUserIdAndStatus(Long userId, OperationStatus status);

    @Query("""
            SELECT f FROM FileOperation f
            WHERE f.user.id = :userId
              AND (:type IS NULL OR f.operationType = :type)
              AND (:status IS NULL OR f.status = :status)
              AND (:search IS NULL OR LOWER(f.fileDisplayName) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(f.operationUuid) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<FileOperation> searchByUser(
            @Param("userId") Long userId,
            @Param("type") OperationType type,
            @Param("status") OperationStatus status,
            @Param("search") String search,
            Pageable pageable);
}
