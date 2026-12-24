package com.securefilewiper.service;

import com.securefilewiper.config.AppProperties;
import com.securefilewiper.model.SystemSetting;
import com.securefilewiper.repository.SystemSettingRepository;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class SettingsService {

    private final SystemSettingRepository settingRepository;
    private final AppProperties appProperties;

    public SettingsService(SystemSettingRepository settingRepository, AppProperties appProperties) {
        this.settingRepository = settingRepository;
        this.appProperties = appProperties;
    }

    public Map<String, Object> getPublicSettings() {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("browserEncryptionAlgorithm", "AES-256-GCM (Web Crypto API)");
        map.put("encryptedContainerFormat", "SFW1 (Version 1, 96-bit random IV, 128-bit GCM auth tag)");
        map.put("maxUploadSizeBytes", appProperties.getStorage().getMaxFileSizeBytes());
        map.put("aiAssistantMode", appProperties.getAi().isGeminiConfigured()
                ? "RAG_SEMANTIC_GEMINI"
                : "LOCAL_RETRIEVAL_FALLBACK (GEMINI_API_KEY not configured)");
        map.put("aiModelConfigured", appProperties.getAi().isGeminiConfigured()
                ? appProperties.getAi().getChatModel()
                : "None (local document retrieval only)");
        map.put("aiAdvisoryOnly", true);

        for (SystemSetting s : settingRepository.findAll()) {
            map.putIfAbsent(s.getSettingKey(), s.getSettingValue());
        }
        return map;
    }
}
