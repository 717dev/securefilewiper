package com.securefilewiper.controller;

import com.securefilewiper.dto.OperationDtos.FileOperationResponse;
import com.securefilewiper.dto.OperationDtos.PageResponse;
import com.securefilewiper.security.UserPrincipal;
import com.securefilewiper.service.OperationService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/files")
public class FileController {

    private final OperationService operationService;

    public FileController(OperationService operationService) {
        this.operationService = operationService;
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<FileOperationResponse> uploadTemp(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestPart("file") MultipartFile file,
            HttpServletRequest request) {
        FileOperationResponse res = operationService.uploadTempFile(principal.getId(), file, clientIp(request));
        return ResponseEntity.status(HttpStatus.CREATED).body(res);
    }

    @PostMapping("/disposable-demo")
    public ResponseEntity<FileOperationResponse> createDisposableDemo(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "16384") int sizeBytes,
            HttpServletRequest request) {
        FileOperationResponse res = operationService.createDisposableDemo(principal.getId(), sizeBytes, clientIp(request));
        return ResponseEntity.status(HttpStatus.CREATED).body(res);
    }

    @GetMapping
    public PageResponse<FileOperationResponse> listActiveTemp(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return operationService.listActiveTempFiles(principal.getId(), page, size);
    }

    @GetMapping("/disposable-demo")
    public PageResponse<FileOperationResponse> listActiveDemo(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return operationService.listActiveDemoFiles(principal.getId(), page, size);
    }

    @GetMapping("/{id}")
    public FileOperationResponse getById(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        return operationService.getOwnedOperation(principal.getId(), id);
    }

    @DeleteMapping("/{id}")
    public FileOperationResponse cleanupTemp(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            HttpServletRequest request) {
        return operationService.cleanupTempFile(principal.getId(), id, clientIp(request));
    }

    @PostMapping("/{id}/overwrite-demo")
    public FileOperationResponse overwriteDemo(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @RequestParam(defaultValue = "3") int passes,
            HttpServletRequest request) {
        return operationService.runDisposableOverwriteDemo(principal.getId(), id, passes, clientIp(request));
    }

    private String clientIp(HttpServletRequest req) {
        String forwarded = req.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return req.getRemoteAddr();
    }
}
