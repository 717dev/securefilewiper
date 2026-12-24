package com.securefilewiper.model;

import com.securefilewiper.model.enums.OperationStatus;
import com.securefilewiper.model.enums.OperationType;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "reports", indexes = {
    @Index(name = "idx_reports_user_created", columnList = "user_id, created_at")
})
public class Report {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "report_uuid", nullable = false, unique = true, length = 36)
    private String reportUuid;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "operation_id")
    private FileOperation operation;

    @Column(nullable = false, length = 200)
    private String title;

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
    @Column(name = "operation_status", nullable = false, length = 32)
    private OperationStatus operationStatus;

    @Column(name = "verification_result", nullable = false, length = 255)
    private String verificationResult;

    @Column(name = "limitations_summary", nullable = false, columnDefinition = "TEXT")
    private String limitationsSummary;

    @Column(name = "sanitization_guidance", columnDefinition = "TEXT")
    private String sanitizationGuidance;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = Instant.now();
        if (this.reportUuid == null) {
            this.reportUuid = UUID.randomUUID().toString();
        }
    }

    public Long getId() { return id; }
    public String getReportUuid() { return reportUuid; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public FileOperation getOperation() { return operation; }
    public void setOperation(FileOperation operation) { this.operation = operation; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public OperationType getOperationType() { return operationType; }
    public void setOperationType(OperationType operationType) { this.operationType = operationType; }
    public String getFileDisplayName() { return fileDisplayName; }
    public void setFileDisplayName(String fileDisplayName) { this.fileDisplayName = fileDisplayName; }
    public Long getFileSizeBytes() { return fileSizeBytes; }
    public void setFileSizeBytes(Long fileSizeBytes) { this.fileSizeBytes = fileSizeBytes; }
    public String getSha256Hash() { return sha256Hash; }
    public void setSha256Hash(String sha256Hash) { this.sha256Hash = sha256Hash; }
    public OperationStatus getOperationStatus() { return operationStatus; }
    public void setOperationStatus(OperationStatus operationStatus) { this.operationStatus = operationStatus; }
    public String getVerificationResult() { return verificationResult; }
    public void setVerificationResult(String verificationResult) { this.verificationResult = verificationResult; }
    public String getLimitationsSummary() { return limitationsSummary; }
    public void setLimitationsSummary(String limitationsSummary) { this.limitationsSummary = limitationsSummary; }
    public String getSanitizationGuidance() { return sanitizationGuidance; }
    public void setSanitizationGuidance(String sanitizationGuidance) { this.sanitizationGuidance = sanitizationGuidance; }
    public Instant getCreatedAt() { return createdAt; }
}
