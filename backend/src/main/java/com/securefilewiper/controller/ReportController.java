package com.securefilewiper.controller;

import com.securefilewiper.dto.OperationDtos.CreateReportRequest;
import com.securefilewiper.dto.OperationDtos.PageResponse;
import com.securefilewiper.dto.OperationDtos.ReportResponse;
import com.securefilewiper.security.UserPrincipal;
import com.securefilewiper.service.ReportService;
import com.securefilewiper.service.ReportService.GeneratedPdf;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @PostMapping
    public ResponseEntity<ReportResponse> generate(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateReportRequest req,
            HttpServletRequest httpRequest) {
        String ip = httpRequest.getHeader("X-Forwarded-For");
        ip = (ip != null && !ip.isBlank()) ? ip.split(",")[0].trim() : httpRequest.getRemoteAddr();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(reportService.generateForOperation(principal.getId(), req, ip));
    }

    @GetMapping
    public PageResponse<ReportResponse> list(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size) {
        return reportService.listReports(principal.getId(), page, size);
    }

    @GetMapping("/{id}")
    public ReportResponse get(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        return reportService.getOwnedReport(principal.getId(), id);
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<byte[]> download(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        GeneratedPdf pdf = reportService.downloadPdf(principal.getId(), id);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + pdf.filename() + "\"")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf.bytes());
    }
}
