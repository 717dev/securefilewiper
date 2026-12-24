package com.securefilewiper.service;

import com.securefilewiper.dto.OperationDtos.DashboardStatsResponse;
import com.securefilewiper.model.enums.OperationStatus;
import com.securefilewiper.model.enums.OperationType;
import com.securefilewiper.model.enums.StorageScope;
import com.securefilewiper.repository.FileOperationRepository;
import com.securefilewiper.repository.ReportRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class DashboardService {

    private final FileOperationRepository operationRepository;
    private final ReportRepository reportRepository;
    private final OperationService operationService;
    private final ReportService reportService;

    public DashboardService(FileOperationRepository operationRepository,
                            ReportRepository reportRepository,
                            OperationService operationService,
                            ReportService reportService) {
        this.operationRepository = operationRepository;
        this.reportRepository = reportRepository;
        this.operationService = operationService;
        this.reportService = reportService;
    }

    @Transactional(readOnly = true)
    public DashboardStatsResponse getStats(Long userId) {
        long encryptions = operationRepository.countByUserIdAndOperationType(userId, OperationType.ENCRYPT);
        long decryptions = operationRepository.countByUserIdAndOperationType(userId, OperationType.DECRYPT);
        long logicalDeletes = operationRepository.countByUserIdAndOperationTypeIn(userId, List.of(
                OperationType.SERVER_TEMP_CLEANUP,
                OperationType.BROWSER_LOGICAL_DELETE,
                OperationType.DISPOSABLE_OVERWRITE_DEMO
        ));
        long failed = operationRepository.countByUserIdAndStatus(userId, OperationStatus.FAILED);
        long pending = operationRepository.countByUserIdAndStatus(userId, OperationStatus.PENDING);
        long reports = reportRepository.countByUserId(userId);
        long tempUploadsActive = operationRepository
                .findByUserIdAndStorageScopeAndTempFileDeletedFalse(
                        userId, StorageScope.SERVER_TEMP_STORAGE, PageRequest.of(0, 1))
                .getTotalElements();

        var recentActivity = operationRepository.findTop10ByUserIdOrderByCreatedAtDesc(userId)
                .stream().map(operationService::toResponse).toList();
        var recentReports = reportRepository.findTop5ByUserIdOrderByCreatedAtDesc(userId)
                .stream().map(reportService::toResponse).toList();

        return new DashboardStatsResponse(
                encryptions, decryptions, logicalDeletes, failed, pending,
                reports, tempUploadsActive, recentActivity, recentReports
        );
    }
}
