# AI + RAG Security Assistant Pipeline

## Architecture

```mermaid
flowchart LR
    DOCS["Curated Trusted Docs<br/>(knowledge/*.md)"] --> LOAD["KnowledgeBaseLoader<br/>Frontmatter + Clean + Chunk"]
    LOAD --> META[("MySQL rag_documents")]
    LOAD --> STORE["KnowledgeVectorStore"]
    STORE --> SVS["Spring AI SimpleVectorStore<br/>(Google GenAI Embeddings)"]
    STORE --> LOC["LocalRetrievalVectorStore<br/>(Lexical Fallback)"]
    Q["User Question"] --> GUARD["Destructive-Action Guardrail"]
    GUARD --> STORE
    STORE --> CTX["&lt;retrieved_evidence&gt; Context"]
    CTX --> LLM["Google Gemini ChatClient<br/>(when GEMINI_API_KEY set)"]
    LLM --> ANS["Answer + Citations + Mode Badge"]
```

## Trusted Knowledge Sources
Stored under `backend/src/main/resources/knowledge/` with frontmatter metadata (`docKey`, `title`, `sourceName`, `sourceVersion`, `publicationDate`, `sourceUrl`, `category`):
1. NIST SP 800-88 (Rev. 1 & Rev. 2 Draft Concepts)
2. Flash Memory, SSD Wear Leveling & Overwrite Limitations
3. ATA Secure Erase, NVMe Sanitize & USB Bridge Limitations
4. USB/SD Recovery, Quick Format & Filesystem Retention
5. Browser-Based AES-256-GCM via Web Crypto API
6. OWASP File Upload & LLM Prompt-Injection Guidance

## Operating Modes
- **`RAG_SEMANTIC_GEMINI`**: Active when `GEMINI_API_KEY` is configured. Uses Spring AI `GoogleGenAiTextEmbeddingModel` + `SimpleVectorStore` + `GoogleGenAiChatModel`.
- **`LOCAL_RETRIEVAL_FALLBACK`**: Active when `GEMINI_API_KEY` is absent or unreachable. Returns real retrieved excerpts with citations and explicitly states LLM synthesis is offline.

## Safety & Anti-Injection
- AI is **strictly advisory** — it has zero capability to execute deletions, overwrites, or hardware commands.
- Requests asking the AI to wipe/delete/bypass confirmation are intercepted by a deterministic guardrail.
- Retrieved chunks are isolated inside `<retrieved_evidence>` tags and treated as untrusted data.
