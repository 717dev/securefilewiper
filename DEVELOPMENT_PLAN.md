# SecureFileWiper — Development Plan

## Workspace Inspection Summary

- **Workspace Path**: `c:\Users\SMART\Desktop\Secure` (initially empty — greenfield project).
- **Java**: `21.0.8 LTS` (installed).
- **Maven**: Not on system `PATH`; cached `apache-maven-3.9.16-bin` exists in `%USERPROFILE%\.m2\wrapper\dists`. We will configure Maven Wrapper (`mvnw.cmd` / `mvnw`).
- **Node.js / npm**: `v22.20.0` / `10.9.3` (installed).
- **Git**: `2.50.1.windows.1` (installed).
- **MySQL**: `MySQL Server 8.0` installed and service `MySQL80` is running.
- **Spring Stack**: Spring Boot `3.5.16` (cached locally) + Spring AI `1.1.0` (`spring-ai-starter-model-google-genai`, `spring-ai-starter-model-google-genai-embedding`).

---

## Development Phases

### Phase 1: Foundation, Database Schema & Authentication
- Create monorepo structure (`backend/`, `frontend/`, `docs/`).
- Configure Spring Boot 3.5.16 + Java 21 + MySQL 8.0 + JPA + Validation + Spring Security + JWT (HttpOnly cookie + Bearer header support).
- Create `schema.sql` with all 7 core tables:
  1. `users`
  2. `user_roles`
  3. `file_operations`
  4. `operation_audit_logs`
  5. `reports`
  6. `rag_documents`
  7. `system_settings`
- Implement Auth APIs (`/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`) with BCrypt hashing, role-based authorization, and profile update.
- Add global exception handler, security headers, CORS, and basic rate limiting filter.

### Phase 2: React Frontend, Dashboard & Browser-Based Cryptography
- Scaffold React + Vite + TypeScript + Tailwind CSS + React Router + Axios + Lucide React + React Hook Form.
- Build a polished cybersecurity SaaS dashboard (dark theme default + optional light theme, responsive sidebar, mobile drawer, toasts, confirmation modals).
- Implement Web Crypto API **AES-256-GCM** encryption & decryption using a documented binary container format (`SFW1`):
  - Magic bytes (`SFW1`), version, salt/params metadata, unique 12-byte random IV, JSON metadata header, ciphertext + 128-bit GCM auth tag.
  - Keys generated via `crypto.subtle.generateKey()` / `crypto.getRandomValues()`, never sent to the backend, never stored in `localStorage`, never logged.
  - Explicit key export/recovery (`.sfwkey` / base64 copy) with irreversible loss warnings.
  - SHA-256 hashing via Web Crypto.
- Implement File Manager with drag-and-drop, metadata inspection, search/filter, and clear Local vs. Server vs. Downloaded Encrypted distinctions.
- Implement File System Access API feature detection and permission-gated local file read/write/delete with graceful fallbacks.

### Phase 3: Controlled Server Operations, Audit History, Reports & Sanitization Engine
- Build isolated server temp-file upload/storage service using server-generated UUIDs, canonical path-traversal guards, ownership verification, and configurable max size.
- Implement Secure Delete workflows:
  - Controlled server temp-file cleanup.
  - Disposable test-file logical overwrite demonstration (explicitly labeled as logical demo only).
  - Honest status labels: `COMPLETED`, `FAILED`, `PARTIALLY_COMPLETED`, `NOT_VERIFIED`, `UNSUPPORTED`.
- Implement deterministic Java **Sanitization Guidance Engine** covering HDD, SATA SSD, NVMe SSD, USB Pendrive, SD Card, External HDD, and External SSD (user-provided inputs clearly labeled).
- Implement Operation History & Audit Logs with pagination, search, and filters.
- Implement downloadable **PDF Report generation** via OpenPDF with accurate, non-misleading security wording.
- Wire Dashboard KPIs and recent activity directly to MySQL data.

### Phase 4: Spring AI + Google Gemini RAG Security Assistant
- Curate legally accessible, trusted knowledge base documents under `backend/src/main/resources/knowledge/` (NIST SP 800-88 Rev. 2 concepts, ATA/NVMe sanitization guidance, flash/SSD limitations, Web Crypto/AES-GCM, OWASP security references) with source name, version, date, and URL metadata.
- Implement RAG pipeline: ingestion -> cleaning -> chunking -> metadata tagging -> embedding -> `KnowledgeVectorStore` abstraction (backed by Spring AI `SimpleVectorStore`) -> semantic retrieval -> prompt-injection-hardened context construction -> Gemini LLM synthesis -> source citations.
- Provide transparent local retrieval fallback when `GEMINI_API_KEY` is absent so the application always remains functional and never fabricates LLM responses or NIST facts.
- AI is strictly advisory and has zero access to destructive operations.

### Phase 5: Security Hardening, Testing, Verification & Deployment
- Backend tests (JUnit 5 + Mockito + Spring Boot Test + H2 test profile): Auth, ownership, path traversal, temp cleanup, operations, audit logs, sanitization guidance, RAG retrieval.
- Crypto round-trip verification across TXT, PDF, JPG, PNG, DOCX, ZIP + wrong key + tampered ciphertext + invalid format + empty file.
- Frontend tests (Vitest + React Testing Library) covering Web Crypto round-trip, components, login, and UI flows.
- Create deployment configs (`Dockerfile`, `vercel.json`, `application-prod.yml`, `.env.example`) and complete docs suite under `docs/`.
- Compile, test, and verify both backend and frontend.

---

## Status Tracker
- [x] Phase 0: Workspace & toolchain inspection
- [x] Phase 1: Project setup, database, auth & backend core
- [x] Phase 2: React frontend, dashboard, Web Crypto enc/dec & file manager
- [x] Phase 3: Secure delete, audit logs, PDF reports & sanitization engine
- [x] Phase 4: Spring AI + Gemini RAG assistant & knowledge base
- [x] Phase 5: Testing, security review, deployment config & docs
