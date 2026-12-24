package com.securefilewiper.model;

import com.securefilewiper.model.enums.OperationStatus;
import com.securefilewiper.model.enums.OperationType;
import com.securefilewiper.model.enums.StorageScope;
import com.securefilewiper.model.enums.VerificationStatus;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "file_operations", indexes = {
    @Index(name = "idx_file_ops_user_created", columnList = "user_id, created_at"),
    @Index(name = "idx_file_ops_status", columnList = "status"),
    @Index(name = "idx_file_ops_type", columnList = "operation_type"),
    @Index(name = "idx_file_ops_storage_ref", columnList = "storage_reference_id")
})
public class FileOperation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "operation_uuid", nullable = false, unique = true, length = 36)
    private String operationUuid;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(name = "operation_type", nullable = false, length = 40)
    private OperationType operationType;

    @Enumerated(EnumType.STRING)
    @Column(name = "storage_scope", nullable = false, length = 40)
    private StorageScope storageScope;

    @Column(name = "file_display_name", nullable = false, length = 255)
    private String fileDisplayName;

    @Column(name = "file_extension", length = 32)
    private String fileExtension;

    @Column(name = "mime_type", length = 120)
    private String mimeType;

    @Column(name = "file_size_bytes", nullable = false)
    private long fileSizeBytes = 0L;

    @Column(name = "sha256_hash", length = 64)
    private String sha256Hash;

    @Column(name = "storage_reference_id", length = 100)
    private String storageReferenceId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private OperationStatus status;

    @Enumerated(EnumType.STRING)
    @Column(name = "verification_status", nullable = false, length = 40)
    private VerificationStatus verificationStatus = VerificationStatus.NOT_VERIFIED;

    @Column(name = "error_category", length = 64)
    private String errorCategory;

    @Column(name = "result_details", columnDefinition = "TEXT")
    private String resultDetails;

    @Column(name = "is_disposable_demo", nullable = false)
    private boolean disposableDemo = false;

    @Column(name = "temp_file_deleted", nullable = false)
    private boolean tempFileDeleted = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
        if (this.operationUuid == null) {
            this.operationUuid = UUID.randomUUID().toString();
        }
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getOperationUuid() { return operationUuid; }
    public void setOperationUuid(String operationUuid) { this.operationUuid = operationUuid; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public OperationType getOperationType() { return operationType; }
    public void setOperationType(OperationType operationType) { this.operationType = operationType; }
    public StorageScope getStorageScope() { return storageScope; }
    public void setStorageScope(StorageScope storageScope) { this.storageScope = storageScope; }
    public String getFileDisplayName() { return fileDisplayName; }
    public void setFileDisplayName(String fileDisplayName) { this.fileDisplayName = fileDisplayName; }
    public String getFileExtension() { return fileExtension; }
    public void setFileExtension(String fileExtension) { this.fileExtension = fileExtension; }
    public String getMimeType() { return mimeType; }
    public void setMimeType(String mimeType) { this.mimeType = mimeType; }
    public long getFileSizeBytes() { return fileSizeBytes; }
    public void setFileSizeBytes(long fileSizeBytes) { this.fileSizeBytes = fileSizeBytes; }
    public String getSha256Hash() { return sha256Hash; }
    public void setSha256Hash(String sha256Hash) { this.sha256Hash = sha256Hash; }
    public String getStorageReferenceId() { return storageReferenceId; }
    public void setStorageReferenceId(String storageReferenceId) { this.storageReferenceId = storageReferenceId; }
    public OperationStatus getStatus() { return status; }
    public void setStatus(OperationStatus status) { this.status = status; }
    public VerificationStatus getVerificationStatus() { return verificationStatus; }
    public void setVerificationStatus(VerificationStatus verificationStatus) { this.verificationStatus = verificationStatus; }
    public String getErrorCategory() { return errorCategory; }
    public void setErrorCategory(String errorCategory) { this.errorCategory = errorCategory; }
    public String getResultDetails() { return resultDetails; }
    public void setResultDetails(String resultDetails) { this.resultDetails = resultDetails; }
    public boolean isDisposableDemo() { return disposableDemo; }
    public void setDisposableDemo(boolean disposableDemo) { this.disposableDemo = disposableDemo; }
    public boolean isTempFileDeleted() { return tempFileDeleted; }
    public void setTempFileDeleted(boolean tempFileDeleted) { this.tempFileDeleted = tempFileDeleted; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
