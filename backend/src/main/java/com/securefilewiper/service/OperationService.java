package com.securefilewiper.service;

import com.securefilewiper.dto.OperationDtos.*;
import com.securefilewiper.exception.ApiException;
import com.securefilewiper.model.FileOperation;
import com.securefilewiper.model.User;
import com.securefilewiper.model.enums.*;
import com.securefilewiper.repository.FileOperationRepository;
import com.securefilewiper.service.FileStorageService.OverwriteDemoResult;
import com.securefilewiper.service.FileStorageService.StoredTempFile;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class OperationService {

    private final FileOperationRepository operationRepository;
    private final FileStorageService fileStorageService;
    private final AuthService authService;
    private final AuditService auditService;

    public OperationService(FileOperationRepository operationRepository,
                            FileStorageService fileStorageService,
                            AuthService authService,
                            AuditService auditService) {
        this.operationRepository = operationRepository;
        this.fileStorageService = fileStorageService;
        this.authService = authService;
        this.auditService = auditService;
    }

    @Transactional
    public FileOperationResponse recordClientOperation(Long userId, CreateOperationRequest req, String clientIp) {
        User user = authService.findUser(userId);
        FileOperation op = new FileOperation();
        op.setUser(user);
        op.setOperationType(req.operationType());
        op.setStorageScope(req.storageScope());
        op.setFileDisplayName(fileStorageService.sanitizeFilename(req.fileDisplayName()));
        op.setFileExtension(req.fileExtension());
        op.setMimeType(req.mimeType());
        op.setFileSizeBytes(req.fileSizeBytes());
        op.setSha256Hash(normalizeHash(req.sha256Hash()));
        op.setStatus(req.status());
        op.setVerificationStatus(req.verificationStatus() != null
                ? req.verificationStatus()
                : defaultVerification(req.operationType(), req.status()));
        op.setErrorCategory(req.errorCategory());
        op.setResultDetails(req.resultDetails());
        op.setDisposableDemo(req.disposableDemo());

        FileOperation saved = operationRepository.save(op);
        auditService.record(user, saved, saved.getOperationType(), saved.getFileDisplayName(),
                saved.getFileSizeBytes(), saved.getSha256Hash(), saved.getStatus(),
                saved.getErrorCategory(), saved.getResultDetails(), saved.getStorageReferenceId(), clientIp);
        return toResponse(saved);
    }

    @Transactional
    public FileOperationResponse uploadTempFile(Long userId, MultipartFile file, String clientIp) {
        User user = authService.findUser(userId);
        StoredTempFile stored = fileStorageService.storeTempUpload(file, userId);

        FileOperation op = new FileOperation();
        op.setUser(user);
        op.setOperationType(OperationType.UPLOAD_TEMP);
        op.setStorageScope(StorageScope.SERVER_TEMP_STORAGE);
        op.setFileDisplayName(stored.displayName());
        op.setFileExtension(stored.extension());
        op.setMimeType(stored.mimeType());
        op.setFileSizeBytes(stored.sizeBytes());
        op.setSha256Hash(stored.sha256Hash());
        op.setStorageReferenceId(stored.storageRefId());
        op.setStatus(OperationStatus.COMPLETED);
        op.setVerificationStatus(VerificationStatus.NOT_VERIFIED);
        op.setResultDetails("Temporary file stored inside isolated server directory with generated UUID reference. This does not modify your local original file.");

        FileOperation saved = operationRepository.save(op);
        auditService.record(user, saved, saved.getOperationType(), saved.getFileDisplayName(),
                saved.getFileSizeBytes(), saved.getSha256Hash(), saved.getStatus(),
                null, saved.getResultDetails(), saved.getStorageReferenceId(), clientIp);
        return toResponse(saved);
    }

    @Transactional
    public FileOperationResponse createDisposableDemo(Long userId, int sizeBytes, String clientIp) {
        User user = authService.findUser(userId);
        StoredTempFile stored = fileStorageService.createDisposableDemoFile(userId, sizeBytes);

        FileOperation op = new FileOperation();
        op.setUser(user);
        op.setOperationType(OperationType.UPLOAD_TEMP);
        op.setStorageScope(StorageScope.DISPOSABLE_DEMO);
        op.setFileDisplayName(stored.displayName());
        op.setFileExtension(stored.extension());
        op.setMimeType(stored.mimeType());
        op.setFileSizeBytes(stored.sizeBytes());
        op.setSha256Hash(stored.sha256Hash());
        op.setStorageReferenceId(stored.storageRefId());
        op.setStatus(OperationStatus.COMPLETED);
        op.setVerificationStatus(VerificationStatus.NOT_VERIFIED);
        op.setDisposableDemo(true);
        op.setResultDetails("Created disposable demonstration file in isolated server storage. Safe for logical overwrite demo only.");

        FileOperation saved = operationRepository.save(op);
        auditService.record(user, saved, saved.getOperationType(), saved.getFileDisplayName(),
                saved.getFileSizeBytes(), saved.getSha256Hash(), saved.getStatus(),
                null, saved.getResultDetails(), saved.getStorageReferenceId(), clientIp);
        return toResponse(saved);
    }

    @Transactional
    public FileOperationResponse cleanupTempFile(Long userId, Long operationId, String clientIp) {
        FileOperation op = findOwned(operationId, userId);
        if (op.getStorageReferenceId() == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "NO_SERVER_FILE",
                    "This record does not reference a server-side temporary file.");
        }
        if (op.isTempFileDeleted()) {
            throw new ApiException(HttpStatus.CONFLICT, "ALREADY_DELETED",
                    "The server temporary file has already been cleaned up.");
        }

        boolean removed = fileStorageService.cleanupTempFile(userId, op.getStorageReferenceId());
        op.setTempFileDeleted(true);
        op.setOperationType(OperationType.SERVER_TEMP_CLEANUP);
        op.setStatus(removed ? OperationStatus.COMPLETED : OperationStatus.PARTIALLY_COMPLETED);
        op.setVerificationStatus(VerificationStatus.LOGICAL_ONLY_NOT_PHYSICALLY_VERIFIED);
        op.setResultDetails(removed
                ? "Server-side temporary file removed from isolated storage. Physical media sanitization of the underlying server storage has not been verified."
                : "Temporary file reference was already absent on disk; database record marked cleaned. Physical media sanitization is not verified.");

        FileOperation saved = operationRepository.save(op);
        auditService.record(op.getUser(), saved, OperationType.SERVER_TEMP_CLEANUP, saved.getFileDisplayName(),
                saved.getFileSizeBytes(), saved.getSha256Hash(), saved.getStatus(),
                null, saved.getResultDetails(), saved.getStorageReferenceId(), clientIp);
        return toResponse(saved);
    }

    @Transactional
    public FileOperationResponse runDisposableOverwriteDemo(Long userId, Long operationId, int passes, String clientIp) {
        FileOperation op = findOwned(operationId, userId);
        if (!op.isDisposableDemo() || op.getStorageScope() != StorageScope.DISPOSABLE_DEMO) {
            throw new ApiException(HttpStatus.FORBIDDEN, "NOT_DISPOSABLE_DEMO",
                    "Overwrite demonstration is strictly restricted to disposable test files created by the application.");
        }
        if (op.isTempFileDeleted() || op.getStorageReferenceId() == null) {
            throw new ApiException(HttpStatus.CONFLICT, "ALREADY_REMOVED",
                    "Disposable demo file has already been removed.");
        }

        OverwriteDemoResult result = fileStorageService.overwriteAndDeleteDisposableFile(
                userId, op.getStorageReferenceId(), passes);

        op.setTempFileDeleted(result.deletedAfterDemo());
        op.setOperationType(OperationType.DISPOSABLE_OVERWRITE_DEMO);
        op.setStatus(result.deletedAfterDemo() ? OperationStatus.COMPLETED : OperationStatus.PARTIALLY_COMPLETED);
        op.setVerificationStatus(VerificationStatus.LOGICAL_ONLY_NOT_PHYSICALLY_VERIFIED);
        op.setResultDetails(String.format(
                "Logical overwrite demo completed (%d pass(es), %d bytes) and unlinked from isolated storage. "
                        + "IMPORTANT: This demonstrates logical file modification ONLY and is NOT proof of physical media sanitization (wear leveling, FTL, CoW, and journaling still apply).",
                result.passesCompleted(), result.bytesOverwritten()));

        FileOperation saved = operationRepository.save(op);
        auditService.record(op.getUser(), saved, OperationType.DISPOSABLE_OVERWRITE_DEMO, saved.getFileDisplayName(),
                saved.getFileSizeBytes(), saved.getSha256Hash(), saved.getStatus(),
                null, saved.getResultDetails(), saved.getStorageReferenceId(), clientIp);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public FileOperationResponse getOwnedOperation(Long userId, Long operationId) {
        return toResponse(findOwned(operationId, userId));
    }

    @Transactional(readOnly = true)
    public FileOperation findOwned(Long operationId, Long userId) {
        return operationRepository.findByIdAndUserId(operationId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "OPERATION_NOT_FOUND",
                        "File operation not found or access denied."));
    }

    @Transactional(readOnly = true)
    public PageResponse<FileOperationResponse> search(Long userId,
                                                      OperationType type,
                                                      OperationStatus status,
                                                      String search,
                                                      int page,
                                                      int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        String cleanSearch = (search != null && !search.isBlank()) ? search.trim() : null;

        Page<FileOperation> result = operationRepository.searchByUser(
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

    @Transactional(readOnly = true)
    public PageResponse<FileOperationResponse> listActiveTempFiles(Long userId, int page, int size) {
        Page<FileOperation> result = operationRepository.findByUserIdAndStorageScopeAndTempFileDeletedFalse(
                userId, StorageScope.SERVER_TEMP_STORAGE,
                PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 50),
                        Sort.by(Sort.Direction.DESC, "createdAt"))
        );
        return new PageResponse<>(
                result.getContent().stream().map(this::toResponse).toList(),
                result.getNumber(), result.getSize(), result.getTotalElements(), result.getTotalPages()
        );
    }

    @Transactional(readOnly = true)
    public PageResponse<FileOperationResponse> listActiveDemoFiles(Long userId, int page, int size) {
        Page<FileOperation> result = operationRepository.findByUserIdAndStorageScopeAndTempFileDeletedFalse(
                userId, StorageScope.DISPOSABLE_DEMO,
                PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 50),
                        Sort.by(Sort.Direction.DESC, "createdAt"))
        );
        return new PageResponse<>(
                result.getContent().stream().map(this::toResponse).toList(),
                result.getNumber(), result.getSize(), result.getTotalElements(), result.getTotalPages()
        );
    }

    private String normalizeHash(String hash) {
        if (hash == null || hash.isBlank()) return null;
        String clean = hash.trim().toLowerCase();
        return clean.matches("^[a-f0-9]{64}$") ? clean : null;
    }

    private VerificationStatus defaultVerification(OperationType type, OperationStatus status) {
        if (status == OperationStatus.FAILED) return VerificationStatus.FAILED_VERIFICATION;
        return switch (type) {
            case ENCRYPT, DECRYPT -> VerificationStatus.VERIFIED_AUTH_TAG;
            case SERVER_TEMP_CLEANUP, BROWSER_LOGICAL_DELETE, DISPOSABLE_OVERWRITE_DEMO ->
                    VerificationStatus.LOGICAL_ONLY_NOT_PHYSICALLY_VERIFIED;
            default -> VerificationStatus.NOT_VERIFIED;
        };
    }

    public FileOperationResponse toResponse(FileOperation op) {
        return new FileOperationResponse(
                op.getId(),
                op.getOperationUuid(),
                op.getOperationType(),
                op.getStorageScope(),
                op.getFileDisplayName(),
                op.getFileExtension(),
                op.getMimeType(),
                op.getFileSizeBytes(),
                op.getSha256Hash(),
                op.getStorageReferenceId(),
                op.getStatus(),
                op.getVerificationStatus(),
                op.getErrorCategory(),
                op.getResultDetails(),
                op.isDisposableDemo(),
                op.isTempFileDeleted(),
                op.getCreatedAt(),
                op.getUpdatedAt()
        );
    }
}
