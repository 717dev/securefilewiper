package com.securefilewiper.service;

import com.securefilewiper.dto.OperationDtos.CreateReportRequest;
import com.securefilewiper.dto.OperationDtos.PageResponse;
import com.securefilewiper.dto.OperationDtos.ReportResponse;
import com.securefilewiper.exception.ApiException;
import com.securefilewiper.model.FileOperation;
import com.securefilewiper.model.Report;
import com.securefilewiper.model.enums.OperationType;
import com.securefilewiper.repository.ReportRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReportService {

    private final ReportRepository reportRepository;
    private final OperationService operationService;
    private final AuditService auditService;
    private final PdfReportGenerator pdfReportGenerator;

    public ReportService(ReportRepository reportRepository,
                         OperationService operationService,
                         AuditService auditService,
                         PdfReportGenerator pdfReportGenerator) {
        this.reportRepository = reportRepository;
        this.operationService = operationService;
        this.auditService = auditService;
        this.pdfReportGenerator = pdfReportGenerator;
    }

    @Transactional
    public ReportResponse generateForOperation(Long userId, CreateReportRequest req, String clientIp) {
        FileOperation op = operationService.findOwned(req.operationId(), userId);

        Report report = new Report();
        report.setUser(op.getUser());
        report.setOperation(op);
        report.setTitle(req.customTitle() != null && !req.customTitle().isBlank()
                ? req.customTitle().trim()
                : buildDefaultTitle(op.getOperationType(), op.getFileDisplayName()));
        report.setOperationType(op.getOperationType());
        report.setFileDisplayName(op.getFileDisplayName());
        report.setFileSizeBytes(op.getFileSizeBytes());
        report.setSha256Hash(op.getSha256Hash());
        report.setOperationStatus(op.getStatus());
        report.setVerificationResult(buildVerificationText(op));
        report.setLimitationsSummary(buildLimitationsText(op));
        report.setSanitizationGuidance(buildGuidanceText(op.getOperationType()));

        Report saved = reportRepository.save(report);
        auditService.record(op.getUser(), op, OperationType.REPORT_GENERATED, op.getFileDisplayName(),
                op.getFileSizeBytes(), op.getSha256Hash(), op.getStatus(),
                null, "Generated downloadable PDF operation report: " + saved.getReportUuid(),
                op.getStorageReferenceId(), clientIp);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<ReportResponse> listReports(Long userId, int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        Page<Report> result = reportRepository.findByUserId(
                userId, PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt")));
        return new PageResponse<>(
                result.getContent().stream().map(this::toResponse).toList(),
                result.getNumber(), result.getSize(), result.getTotalElements(), result.getTotalPages());
    }

    @Transactional(readOnly = true)
    public ReportResponse getOwnedReport(Long userId, Long reportId) {
        Report report = findOwned(reportId, userId);
        return toResponse(report);
    }

    @Transactional(readOnly = true)
    public GeneratedPdf downloadPdf(Long userId, Long reportId) {
        Report report = findOwned(reportId, userId);
        byte[] pdfBytes = pdfReportGenerator.generate(report, report.getUser().getEmail());
        String filename = "securefilewiper-report-" + report.getReportUuid().substring(0, 8) + ".pdf";
        return new GeneratedPdf(filename, pdfBytes);
    }

    private Report findOwned(Long reportId, Long userId) {
        return reportRepository.findByIdAndUserId(reportId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "REPORT_NOT_FOUND",
                        "Report not found or access denied."));
    }

    private String buildDefaultTitle(OperationType type, String fileName) {
        String label = switch (type) {
            case ENCRYPT -> "Encryption Operation Report";
            case DECRYPT -> "Decryption Operation Report";
            case SERVER_TEMP_CLEANUP -> "Server Temp Cleanup Report";
            case BROWSER_LOGICAL_DELETE -> "Browser Logical Delete Report";
            case DISPOSABLE_OVERWRITE_DEMO -> "Disposable Overwrite Demo Report";
            default -> "File Operation Report";
        };
        return label + " — " + (fileName != null ? fileName : "File");
    }

    private String buildVerificationText(FileOperation op) {
        return switch (op.getOperationType()) {
            case ENCRYPT -> op.getStatus().name().equals("COMPLETED")
                    ? "Encryption completed. Ciphertext container (SFW1) and GCM authentication tag generated client-side."
                    : "Encryption did not complete successfully.";
            case DECRYPT -> op.getStatus().name().equals("COMPLETED")
                    ? "Decryption succeeded and AES-256-GCM authentication tag verified integrity."
                    : "Decryption failed authentication or format validation.";
            case SERVER_TEMP_CLEANUP ->
                    "Logical server cleanup completed. Physical sanitization of underlying storage has NOT been verified.";
            case BROWSER_LOGICAL_DELETE ->
                    "Browser-level logical deletion requested. Physical sanitization of flash/magnetic media has NOT been verified.";
            case DISPOSABLE_OVERWRITE_DEMO ->
                    "Logical overwrite demonstration executed on disposable test file only. Not proof of physical media sanitization.";
            default -> op.getVerificationStatus().name();
        };
    }

    private String buildLimitationsText(FileOperation op) {
        return switch (op.getOperationType()) {
            case ENCRYPT ->
                    "Encryption protects confidentiality using AES-256-GCM in the browser. Raw keys are never sent to the server. "
                            + "Losing the exported key makes recovery infeasible. JavaScript cannot guarantee secure memory zeroization of transient buffers. "
                            + "Original unencrypted copies may still exist on disk unless appropriately handled.";
            case DECRYPT ->
                    "Decryption verified ciphertext authenticity via the 128-bit GCM tag. Save decrypted copies securely; "
                            + "plaintext files placed on local storage remain subject to OS caching, journaling, and backups.";
            case SERVER_TEMP_CLEANUP, BROWSER_LOGICAL_DELETE, DISPOSABLE_OVERWRITE_DEMO ->
                    "Logical deletion completed. Physical sanitization of the underlying storage medium has not been verified. "
                            + "On SSDs, NVMe drives, USB flash drives, and SD cards, wear leveling, Flash Translation Layer (FTL) remapping, "
                            + "overprovisioning, bad-block remapping, copy-on-write filesystems, and snapshots prevent standard overwrites "
                            + "or file deletions from guaranteeing permanent physical erasure.";
            default ->
                    "This report documents application-level metadata only. Ordinary application logs are not tamper-proof hardware audit records.";
        };
    }

    private String buildGuidanceText(OperationType type) {
        if (type == OperationType.SERVER_TEMP_CLEANUP
                || type == OperationType.BROWSER_LOGICAL_DELETE
                || type == OperationType.DISPOSABLE_OVERWRITE_DEMO) {
            return "Consult the Sanitization Guide and deterministic Guidance Engine for media-specific NIST SP 800-88 "
                    + "Clear, Purge, and Destroy approaches. Verify device hardware capabilities (e.g., ATA Secure Erase, "
                    + "NVMe Sanitize, or Cryptographic Erase) before claiming Purge-level sanitization.";
        }
        return "Maintain verified backups of encrypted files and store recovery keys separately from ciphertext.";
    }

    public ReportResponse toResponse(Report r) {
        return new ReportResponse(
                r.getId(),
                r.getReportUuid(),
                r.getOperation() != null ? r.getOperation().getId() : null,
                r.getTitle(),
                r.getOperationType(),
                r.getFileDisplayName(),
                r.getFileSizeBytes(),
                r.getSha256Hash(),
                r.getOperationStatus(),
                r.getVerificationResult(),
                r.getLimitationsSummary(),
                r.getSanitizationGuidance(),
                r.getCreatedAt()
        );
    }

    public record GeneratedPdf(String filename, byte[] bytes) {}
}
