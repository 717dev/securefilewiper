package com.securefilewiper.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public class SanitizationAndAiDtos {

    public record SanitizationAnalyzeRequest(
            @NotBlank(message = "Device category is required")
            String deviceCategory,

            @NotBlank(message = "Storage technology is required")
            String storageTechnology,

            @NotBlank(message = "Intended outcome is required")
            String intendedOutcome,

            @NotBlank(message = "Assurance requirement is required")
            String assuranceRequirement,

            List<String> reportedHardwareCapabilities,

            boolean hasExternalUsbBridge,

            boolean hardwareEncryptionEnabled
    ) {}

    public record SanitizationMethodInfo(
            String id,
            String name,
            String nistCategory,
            String summary,
            List<String> applicableMedia,
            List<String> limitations,
            String verificationStandard,
            boolean webBrowserCapable
    ) {}

    public record SanitizationAnalyzeResponse(
            String inputSourceLabel,
            String deviceCategory,
            String storageTechnology,
            String nistTargetCategory,
            List<String> potentiallyApplicableMethods,
            List<String> requiredCapabilityChecks,
            List<String> knownLimitations,
            List<String> verificationRequirements,
            List<String> recommendedNextSteps,
            String honestyDisclaimer
    ) {}

    public record AiChatRequest(
            @NotBlank(message = "Question is required")
            @Size(min = 3, max = 1500, message = "Question must be between 3 and 1500 characters")
            String question,

            @Size(max = 80)
            String storageContext
    ) {}

    public record SourceCitation(
            String docKey,
            String title,
            String sourceName,
            String sourceVersion,
            String publicationDate,
            String sourceUrl,
            String excerpt,
            double relevanceScore
    ) {}

    public record AiChatResponse(
            String answer,
            String mode,
            boolean evidenceSufficient,
            String advisoryNotice,
            List<SourceCitation> citations,
            String modelUsed
    ) {}

    public record RagSourceSummary(
            String docKey,
            String title,
            String sourceName,
            String sourceVersion,
            String publicationDate,
            String sourceUrl,
            String category,
            int chunkCount,
            String indexedMode
    ) {}
}
