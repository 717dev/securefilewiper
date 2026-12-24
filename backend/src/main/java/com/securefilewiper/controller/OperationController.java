package com.securefilewiper.controller;

import com.securefilewiper.dto.OperationDtos.CreateOperationRequest;
import com.securefilewiper.dto.OperationDtos.FileOperationResponse;
import com.securefilewiper.dto.OperationDtos.PageResponse;
import com.securefilewiper.model.enums.OperationStatus;
import com.securefilewiper.model.enums.OperationType;
import com.securefilewiper.security.UserPrincipal;
import com.securefilewiper.service.OperationService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/operations")
public class OperationController {

    private final OperationService operationService;

    public OperationController(OperationService operationService) {
        this.operationService = operationService;
    }

    @PostMapping
    public ResponseEntity<FileOperationResponse> record(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateOperationRequest req,
            HttpServletRequest httpRequest) {
        String ip = httpRequest.getHeader("X-Forwarded-For");
        ip = (ip != null && !ip.isBlank()) ? ip.split(",")[0].trim() : httpRequest.getRemoteAddr();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(operationService.recordClientOperation(principal.getId(), req, ip));
    }

    @GetMapping
    public PageResponse<FileOperationResponse> list(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) OperationType type,
            @RequestParam(required = false) OperationStatus status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size) {
        return operationService.search(principal.getId(), type, status, search, page, size);
    }

    @GetMapping("/{id}")
    public FileOperationResponse get(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        return operationService.getOwnedOperation(principal.getId(), id);
    }

    @GetMapping("/{id}/status")
    public Map<String, Object> status(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        FileOperationResponse op = operationService.getOwnedOperation(principal.getId(), id);
        return Map.of(
                "id", op.id(),
                "operationUuid", op.operationUuid(),
                "status", op.status(),
                "verificationStatus", op.verificationStatus(),
                "updatedAt", op.updatedAt()
        );
    }
}
