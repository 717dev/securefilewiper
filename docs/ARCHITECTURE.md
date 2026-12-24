# SecureFileWiper — System Architecture

## High-Level Architecture

```mermaid
flowchart TB
    subgraph Browser["Client Browser (Zero-Knowledge Zone)"]
        UI["React + TypeScript + Tailwind SPA"]
        WC["Web Crypto Engine (AES-256-GCM / SFW1)"]
        FSA["File System Access API (Feature-Detected)"]
        UI --> WC
        UI --> FSA
    end

    subgraph Backend["Spring Boot 3.5 / Java 21 API"]
        SEC["Spring Security + JWT Filter + RateLimitFilter"]
        CTRL["REST Controllers"]
        SVC["Operation, Auth, Audit, Report & PDF Services"]
        GUIDE["Deterministic Sanitization Guidance Engine"]
        FS["Isolated Temp Storage (UUID Refs + Path Guard)"]
        RAG["RagSecurityService (Spring AI + Guardrails)"]
        VS["KnowledgeVectorStore (SimpleVectorStore / Local Fallback)"]

        SEC --> CTRL
        CTRL --> SVC
        CTRL --> GUIDE
        CTRL --> RAG
        SVC --> FS
        RAG --> VS
    end

    subgraph External["Persistence & AI"]
        DB[("MySQL 8.0")]
        GEM["Google Gemini API (Chat + Embeddings)"]
    end

    UI -- "HTTPS JSON + HttpOnly JWT Cookie (NO raw keys)" --> SEC
    SVC --> DB
    RAG -- "Optional when GEMINI_API_KEY set" --> GEM
```

## Key Architectural Principles

1. **Zero-Knowledge Encryption Boundary**: Encryption/decryption keys are generated strictly in the browser via `crypto.subtle.generateKey()` and never cross the network boundary to the backend or database.
2. **Explicit Storage Scope Separation**: Every operation distinguishes `LOCAL_DEVICE`, `SERVER_TEMP_STORAGE`, `DOWNLOADED_ENCRYPTED_COPY`, and `DISPOSABLE_DEMO`.
3. **Deterministic Control**: All file actions and sanitization rules are executed by deterministic Java/TypeScript logic. The AI assistant is strictly advisory.
4. **Pluggable Vector Store**: `KnowledgeVectorStore` abstracts `SimpleVectorStore` (and local lexical fallback) so a persistent vector database (e.g., PgVector, Qdrant) can be dropped in without changing business logic.
