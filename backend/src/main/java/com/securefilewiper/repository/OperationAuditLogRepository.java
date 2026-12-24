package com.securefilewiper.repository;

import com.securefilewiper.model.OperationAuditLog;
import com.securefilewiper.model.enums.OperationStatus;
import com.securefilewiper.model.enums.OperationType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OperationAuditLogRepository extends JpaRepository<OperationAuditLog, Long> {

    @Query("""
            SELECT a FROM OperationAuditLog a
            WHERE a.user.id = :userId
              AND (:type IS NULL OR a.operationType = :type)
              AND (:status IS NULL OR a.status = :status)
              AND (:search IS NULL OR LOWER(COALESCE(a.fileDisplayName, '')) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(a.auditUuid) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(a.resultDetails, '')) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<OperationAuditLog> searchByUser(
            @Param("userId") Long userId,
            @Param("type") OperationType type,
            @Param("status") OperationStatus status,
            @Param("search") String search,
            Pageable pageable);
}
