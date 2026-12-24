package com.securefilewiper.model;

import com.securefilewiper.model.enums.OperationStatus;
import com.securefilewiper.model.enums.OperationType;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "operation_audit_logs", indexes = {
    @Index(name = "idx_audit_user_created", columnList = "user_id, created_at"),
    @Index(name = "idx_audit_status", columnList = "status"),
    @Index(name = "idx_audit_type", columnList = "operation_type")
})
public class OperationAuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "audit_uuid", nullable = false, unique = true, length = 36)
    private String auditUuid;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "operation_id")
    private FileOperation operation;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(name = "operation_type", nullable = false, length = 40)
    private OperationType operationType;

    @Column(name = "file_display_name", length = 255)
    private String fileDisplayName;

    @Column(name = "file_size_bytes")
    private Long fileSizeBytes;

    @Column(name = "sha256_hash", length = 64)
    private String sha256Hash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private OperationStatus status;

    @Column(name = "error_category", length = 64)
    private String errorCategory;

    @Column(name = "result_details", columnDefinition = "TEXT")
    private String resultDetails;

    @Column(name = "storage_reference_id", length = 100)
    private String storageReferenceId;

    @Column(name = "client_ip", length = 64)
    private String clientIp;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = Instant.now();
        if (this.auditUuid == null) {
            this.auditUuid = UUID.randomUUID().toString();
        }
    }

    public Long getId() { return id; }
    public String getAuditUuid() { return auditUuid; }
    public FileOperation getOperation() { return operation; }
    public void setOperation(FileOperation operation) { this.operation = operation; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public OperationType getOperationType() { return operationType; }
    public void setOperationType(OperationType operationType) { this.operationType = operationType; }
    public String getFileDisplayName() { return fileDisplayName; }
    public void setFileDisplayName(String fileDisplayName) { this.fileDisplayName = fileDisplayName; }
    public Long getFileSizeBytes() { return fileSizeBytes; }
    public void setFileSizeBytes(Long fileSizeBytes) { this.fileSizeBytes = fileSizeBytes; }
    public String getSha256Hash() { return sha256Hash; }
    public void setSha256Hash(String sha256Hash) { this.sha256Hash = sha256Hash; }
    public OperationStatus getStatus() { return status; }
    public void setStatus(OperationStatus status) { this.status = status; }
    public String getErrorCategory() { return errorCategory; }
    public void setErrorCategory(String errorCategory) { this.errorCategory = errorCategory; }
    public String getResultDetails() { return resultDetails; }
    public void setResultDetails(String resultDetails) { this.resultDetails = resultDetails; }
    public String getStorageReferenceId() { return storageReferenceId; }
    public void setStorageReferenceId(String storageReferenceId) { this.storageReferenceId = storageReferenceId; }
    public String getClientIp() { return clientIp; }
    public void setClientIp(String clientIp) { this.clientIp = clientIp; }
    public Instant getCreatedAt() { return createdAt; }
}
