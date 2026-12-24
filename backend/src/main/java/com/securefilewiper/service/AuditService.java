package com.securefilewiper.service;

import com.securefilewiper.dto.OperationDtos.AuditLogResponse;
import com.securefilewiper.dto.OperationDtos.PageResponse;
import com.securefilewiper.model.FileOperation;
import com.securefilewiper.model.OperationAuditLog;
import com.securefilewiper.model.User;
import com.securefilewiper.model.enums.OperationStatus;
import com.securefilewiper.model.enums.OperationType;
import com.securefilewiper.repository.OperationAuditLogRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuditService {

    private final OperationAuditLogRepository auditLogRepository;

    public AuditService(OperationAuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional
    public OperationAuditLog record(User user,
                                    FileOperation operation,
                                    OperationType type,
                                    String fileDisplayName,
                                    Long fileSizeBytes,
                                    String sha256Hash,
                                    OperationStatus status,
                                    String errorCategory,
                                    String resultDetails,
                                    String storageReferenceId,
                                    String clientIp) {
        OperationAuditLog entry = new OperationAuditLog();
        entry.setUser(user);
        entry.setOperation(operation);
        entry.setOperationType(type);
        entry.setFileDisplayName(sanitizeDisplay(fileDisplayName));
        entry.setFileSizeBytes(fileSizeBytes);
        entry.setSha256Hash(sha256Hash);
        entry.setStatus(status);
        entry.setErrorCategory(errorCategory);
        entry.setResultDetails(sanitizeDisplay(resultDetails));
        entry.setStorageReferenceId(storageReferenceId);
        entry.setClientIp(clientIp != null && clientIp.length() <= 64 ? clientIp : null);
        return auditLogRepository.save(entry);
    }

    @Transactional(readOnly = true)
    public PageResponse<AuditLogResponse> search(Long userId,
                                                 OperationType type,
                                                 OperationStatus status,
                                                 String search,
                                                 int page,
                                                 int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        String cleanSearch = (search != null && !search.isBlank()) ? search.trim() : null;

        Page<OperationAuditLog> result = auditLogRepository.searchByUser(
                userId, type, status, cleanSearch,
                PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt"))
        );

        return new PageResponse<>(
                result.getContent().stream().map(this::toResponse).toList(),
                result.getNumber(),
                result.getSize(),
                result.getTotalElements(),
                result.getTotalPages()
        );
    }

    private String sanitizeDisplay(String value) {
        if (value == null) return null;
        return value.length() > 2000 ? value.substring(0, 2000) : value;
    }

    private AuditLogResponse toResponse(OperationAuditLog a) {
        return new AuditLogResponse(
                a.getId(),
                a.getAuditUuid(),
                a.getOperation() != null ? a.getOperation().getId() : null,
                a.getOperationType(),
                a.getFileDisplayName(),
                a.getFileSizeBytes(),
                a.getSha256Hash(),
                a.getStatus(),
                a.getErrorCategory(),
                a.getResultDetails(),
                a.getStorageReferenceId(),
                a.getCreatedAt()
        );
    }
}
