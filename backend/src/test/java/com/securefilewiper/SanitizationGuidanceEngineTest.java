package com.securefilewiper;

import com.securefilewiper.dto.SanitizationAndAiDtos.SanitizationAnalyzeRequest;
import com.securefilewiper.service.SanitizationGuidanceEngine;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class SanitizationGuidanceEngineTest {

    private final SanitizationGuidanceEngine engine = new SanitizationGuidanceEngine();

    @Test
    void identifiesNvmeSanitizeAndWearLevelingCaveats() {
        var res = engine.analyze(new SanitizationAnalyzeRequest(
                "NVME_SSD", "NVMe NAND Flash", "REUSE", "HIGH_PURGE", List.of(), false, false));
        assertTrue(res.inputSourceLabel().contains("USER_PROVIDED"));
        assertTrue(res.potentiallyApplicableMethods().stream().anyMatch(m -> m.contains("NVMe Sanitize")));
        assertTrue(res.knownLimitations().stream().anyMatch(l -> l.toLowerCase().contains("wear-leveled")));
        assertTrue(res.honestyDisclaimer().contains("NOT automatically detected"));
    }

    @Test
    void warnsOnExternalUsbBridge() {
        var res = engine.analyze(new SanitizationAnalyzeRequest(
                "EXTERNAL_SSD", "SATA SSD NAND Flash", "DISPOSAL", "HIGH_PURGE", List.of(), true, false));
        assertTrue(res.requiredCapabilityChecks().stream().anyMatch(c -> c.contains("USB bridge")));
        assertTrue(hasBridgeWarning(res.knownLimitations()));
    }

    @Test
    void listsMultipleSanitizationMethods() {
        var methods = engine.listMethods();
        assertTrue(methods.size() >= 6);
        assertTrue(methods.stream().anyMatch(m -> m.id().equals("nvme-sanitize")));
        assertTrue(methods.stream().anyMatch(m -> m.id().equals("crypto-erase")));
    }

    // helper assertion check via actual field
    private boolean hasBridgeWarning(List<String> list) {
        return list.stream().anyMatch(s -> s.toLowerCase().contains("bridge"));
    }
}
