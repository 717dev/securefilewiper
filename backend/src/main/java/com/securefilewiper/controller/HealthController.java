package com.securefilewiper.controller;

import com.securefilewiper.config.AppProperties;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

@RestController
@RequestMapping("/api/health")
public class HealthController {

    private final AppProperties appProperties;

    public HealthController(AppProperties appProperties) {
        this.appProperties = appProperties;
    }

    @GetMapping
    public Map<String, Object> health() {
        return Map.of(
                "status", "UP",
                "application", "SecureFileWiper",
                "timestamp", Instant.now().toString(),
                "aiMode", appProperties.getAi().isGeminiConfigured()
                        ? "RAG_SEMANTIC_GEMINI"
                        : "LOCAL_RETRIEVAL_FALLBACK"
        );
    }
}
