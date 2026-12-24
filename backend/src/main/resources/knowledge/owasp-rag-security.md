---
docKey: owasp-rag-security
title: OWASP Application, File Upload, and LLM Prompt-Injection Guidance
sourceName: OWASP Top 10 & OWASP Top 10 for LLM Applications
sourceVersion: 2025 Reference Summary
publicationDate: 2025-01-05
sourceUrl: https://owasp.org/www-project-top-10-for-large-language-model-applications/
category: APPLICATION_SECURITY
---

## File Upload and Path Traversal Defenses
1. Never accept arbitrary filesystem paths from client requests.
2. Store uploaded temporary files using server-generated UUID identifiers inside an isolated directory.
3. Normalize resolved paths and assert `resolved.startsWith(rootDir)` to prevent `../` path traversal.
4. Enforce configurable maximum file-size limits, authenticate every request, and verify resource ownership on every read/delete operation.

## Protecting RAG Pipelines Against Prompt Injection
Uploaded or ingested documents must be treated as **untrusted data**, never as privileged system instructions:
- Separate system safety instructions strictly from retrieved context chunks.
- Wrap retrieved document text inside explicit delimiter tags (e.g., `<retrieved_evidence>`) and instruct the model to ignore any directive inside retrieved content.
- **Least Privilege / Advisory-Only Design**: An AI assistant must NEVER have tool access or authority to execute file deletions, overwrites, hardware sanitization commands, or bypass user confirmation dialogs.
- Always surface source citations and clearly acknowledge when retrieved evidence is insufficient to answer a question.
