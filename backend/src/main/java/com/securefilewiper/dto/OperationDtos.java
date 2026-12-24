package com.securefilewiper.dto;

import com.securefilewiper.model.enums.OperationStatus;
import com.securefilewiper.model.enums.OperationType;
import com.securefilewiper.model.enums.StorageScope;
import com.securefilewiper.model.enums.VerificationStatus;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public class OperationDtos {

    public record CreateOperationRequest(
            @NotNull(message = "Operation type is required")
            OperationType operationType,

            @NotNull(message = "Storage scope is required")
            StorageScope storageScope,

            @NotBlank(message = "File display name is required")
            @Size(max = 255)
            String fileDisplayName,

            @Size(max = 32)
            String fileExtension,

            @Size(max = 120)
            String mimeType,

            @Min(0)
            long fileSizeBytes,

            @Size(max = 64)
            String sha256Hash,

            @NotNull(message = "Status is required")
            OperationStatus status,

            VerificationStatus verificationStatus,

            @Size(max = 64)
            String errorCategory,

            @Size(max = 2000)
            String resultDetails,

            boolean disposableDemo
    ) {}

    public record FileOperationResponse(
            Long id,
            String operationUuid,
            OperationType operationType,
            StorageScope storageScope,
            String fileDisplayName,
            String fileExtension,
            String mimeType,
            long fileSizeBytes,
            String sha256Hash,
            String storageReferenceId,
            OperationStatus status,
            VerificationStatus verificationStatus,
            String errorCategory,
            String resultDetails,
            boolean disposableDemo,
            boolean tempFileDeleted,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record AuditLogResponse(
            Long id,
            String auditUuid,
            Long operationId,
            OperationType operationType,
            String fileDisplayName,
            Long fileSizeBytes,
            String sha256Hash,
            OperationStatus status,
            String errorCategory,
            String resultDetails,
            String storageReferenceId,
            Instant createdAt
    ) {}

    public record ReportResponse(
            Long id,
            String reportUuid,
            Long operationId,
            String title,
            OperationType operationType,
            String fileDisplayName,
            Long fileSizeBytes,
            String sha256Hash,
            OperationStatus operationStatus,
            String verificationResult,
            String limitationsSummary,
            String sanitizationGuidance,
            Instant createdAt
    ) {}

    public record CreateReportRequest(
            @NotNull(message = "Operation ID is required")
            Long operationId,

            @Size(max = 200)
            String customTitle
    ) {}

    public record DashboardStatsResponse(
            long totalEncryptionOperations,
            long totalDecryptionOperations,
            long totalLogicalDeleteOperations,
            long totalFailedOperations,
            long totalPendingOperations,
            long totalReports,
            long totalTempUploadsActive,
            List<FileOperationResponse> recentActivity,
            List<ReportResponse> recentReports
    ) {}

    public record PageResponse<T>(
            List<T> items,
            int page,
            int size,
            long totalElements,
            int totalPages
    ) {}
}
