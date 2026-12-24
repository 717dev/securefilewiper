package com.securefilewiper.controller;

import com.securefilewiper.dto.OperationDtos.DashboardStatsResponse;
import com.securefilewiper.security.UserPrincipal;
import com.securefilewiper.service.DashboardService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/stats")
    public DashboardStatsResponse stats(@AuthenticationPrincipal UserPrincipal principal) {
        return dashboardService.getStats(principal.getId());
    }
}
