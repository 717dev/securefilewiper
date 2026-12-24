package com.securefilewiper.controller;

import com.securefilewiper.dto.SanitizationAndAiDtos.SanitizationAnalyzeRequest;
import com.securefilewiper.dto.SanitizationAndAiDtos.SanitizationAnalyzeResponse;
import com.securefilewiper.dto.SanitizationAndAiDtos.SanitizationMethodInfo;
import com.securefilewiper.service.SanitizationGuidanceEngine;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/sanitization")
public class SanitizationController {

    private final SanitizationGuidanceEngine guidanceEngine;

    public SanitizationController(SanitizationGuidanceEngine guidanceEngine) {
        this.guidanceEngine = guidanceEngine;
    }

    @GetMapping("/methods")
    public List<SanitizationMethodInfo> methods() {
        return guidanceEngine.listMethods();
    }

    @PostMapping("/analyze")
    public SanitizationAnalyzeResponse analyze(@Valid @RequestBody SanitizationAnalyzeRequest req) {
        return guidanceEngine.analyze(req);
    }
}
