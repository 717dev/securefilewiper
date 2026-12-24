package com.securefilewiper.repository;

import com.securefilewiper.model.Report;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ReportRepository extends JpaRepository<Report, Long> {
    Page<Report> findByUserId(Long userId, Pageable pageable);
    Optional<Report> findByIdAndUserId(Long id, Long userId);
    Optional<Report> findByReportUuidAndUserId(String reportUuid, Long userId);
    List<Report> findTop5ByUserIdOrderByCreatedAtDesc(Long userId);
    long countByUserId(Long userId);
}
