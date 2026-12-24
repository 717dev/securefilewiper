package com.securefilewiper.controller;

import com.securefilewiper.ai.RagSecurityService;
import com.securefilewiper.dto.SanitizationAndAiDtos.AiChatRequest;
import com.securefilewiper.dto.SanitizationAndAiDtos.AiChatResponse;
import com.securefilewiper.dto.SanitizationAndAiDtos.RagSourceSummary;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/ai")
public class AiController {

    private final RagSecurityService ragSecurityService;

    public AiController(RagSecurityService ragSecurityService) {
        this.ragSecurityService = ragSecurityService;
    }

    @PostMapping("/chat")
    public AiChatResponse chat(@Valid @RequestBody AiChatRequest req) {
        return ragSecurityService.ask(req);
    }

    @GetMapping("/sources")
    public List<RagSourceSummary> sources() {
        return ragSecurityService.listSources();
    }
}
