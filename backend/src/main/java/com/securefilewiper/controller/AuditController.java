package com.securefilewiper.controller;

import com.securefilewiper.dto.OperationDtos.AuditLogResponse;
import com.securefilewiper.dto.OperationDtos.PageResponse;
import com.securefilewiper.model.enums.OperationStatus;
import com.securefilewiper.model.enums.OperationType;
import com.securefilewiper.security.UserPrincipal;
import com.securefilewiper.service.AuditService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/audit-logs")
public class AuditController {

    private final AuditService auditService;

    public AuditController(AuditService auditService) {
        this.auditService = auditService;
    }

    @GetMapping
    public PageResponse<AuditLogResponse> list(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) OperationType type,
            @RequestParam(required = false) OperationStatus status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size) {
        return auditService.search(principal.getId(), type, status, search, page, size);
    }
}
