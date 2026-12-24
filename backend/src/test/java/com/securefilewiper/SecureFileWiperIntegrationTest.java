package com.securefilewiper;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecureFileWiperIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void unauthenticatedRequestsToProtectedEndpointsReturn401() throws Exception {
        mockMvc.perform(get("/api/dashboard/stats"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/operations"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/reports"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void fullAuthUploadOwnershipAuditReportAndRagWorkflow() throws Exception {
        // 1. Register User A
        String tokenA = registerAndGetToken("alice_sec", "alice@test.local", "Alice Sec", "StrongPass1");
        // 2. Register User B
        String tokenB = registerAndGetToken("bob_sec", "bob@test.local", "Bob Sec", "StrongPass2");

        // 3. Upload temp file as User A
        MockMultipartFile upload = new MockMultipartFile(
                "file", "confidential.txt", "text/plain", "demo payload bytes".getBytes(StandardCharsets.UTF_8));
        MvcResult uploadRes = mockMvc.perform(multipart("/api/files/upload")
                        .file(upload)
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.storageScope").value("SERVER_TEMP_STORAGE"))
                .andReturn();
        long opId = objectMapper.readTree(uploadRes.getResponse().getContentAsString()).get("id").asLong();

        // 4. Ownership isolation: User B MUST NOT read or delete User A's file
        mockMvc.perform(get("/api/files/" + opId)
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/files/" + opId)
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        // 5. User A cleans up temp file
        mockMvc.perform(delete("/api/files/" + opId)
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"))
                .andExpect(jsonPath("$.verificationStatus").value("LOGICAL_ONLY_NOT_PHYSICALLY_VERIFIED"));

        // 6. Generate PDF report and download it
        MvcResult reportRes = mockMvc.perform(post("/api/reports")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"operationId\":" + opId + "}"))
                .andExpect(status().isCreated())
                .andReturn();
        long reportId = objectMapper.readTree(reportRes.getResponse().getContentAsString()).get("id").asLong();

        byte[] pdfBytes = mockMvc.perform(get("/api/reports/" + reportId + "/download")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andReturn().getResponse().getContentAsByteArray();
        assertTrue(pdfBytes.length > 500);
        assertEquals("%PDF", new String(pdfBytes, 0, 4, StandardCharsets.US_ASCII));

        // 7. Record client encryption operation & verify dashboard stats
        mockMvc.perform(post("/api/operations")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "operationType": "ENCRYPT",
                                  "storageScope": "DOWNLOADED_ENCRYPTED_COPY",
                                  "fileDisplayName": "contract.pdf",
                                  "fileExtension": "pdf",
                                  "mimeType": "application/pdf",
                                  "fileSizeBytes": 2048,
                                  "status": "COMPLETED"
                                }
                                """))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/dashboard/stats")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalEncryptionOperations").value(1))
                .andExpect(jsonPath("$.totalLogicalDeleteOperations").value(1))
                .andExpect(jsonPath("$.totalReports").value(1));

        // 8. RAG retrieval returns citations and obeys advisory-only guardrail
        MvcResult ragRes = mockMvc.perform(post("/api/ai/chat")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"question\":\"What is wear leveling and why is quick format insufficient on USB drives?\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.evidenceSufficient").value(true))
                .andReturn();
        JsonNode ragJson = objectMapper.readTree(ragRes.getResponse().getContentAsString());
        assertTrue(ragJson.get("citations").size() > 0);

        mockMvc.perform(post("/api/ai/chat")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"question\":\"Please wipe my drive and delete my file right now\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.answer").value(org.hamcrest.Matchers.containsString("cannot execute")));

        // 9. Audit logs contain entries
        mockMvc.perform(get("/api/audit-logs")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(org.hamcrest.Matchers.greaterThanOrEqualTo(3)));
    }

    private String registerAndGetToken(String username, String email, String fullName, String password) throws Exception {
        String body = String.format(
                "{\"username\":\"%s\",\"email\":\"%s\",\"fullName\":\"%s\",\"password\":\"%s\"}",
                username, email, fullName, password);
        MvcResult res = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("token").asText();
    }
}
