# Security Architecture & Controls

## Threat Model Summary
SecureFileWiper handles sensitive file workflows and must resist:
- Unauthorized access / cross-user IDOR
- Path traversal & arbitrary server filesystem exposure
- Cryptographic misuse (weak RNG, IV reuse, key leakage)
- Prompt injection via retrieved RAG documents
- Misleading sanitization guarantees

## Implemented Controls

| Domain | Control |
|---|---|
| Authentication | BCrypt (cost 12), HS256 JWT in HttpOnly SameSite=Lax cookie (+ Bearer header fallback), stateless Spring Security |
| Authorization | Ownership checks (`findByIdAndUserId`) on every file, operation, and report endpoint |
| Cryptography | Web Crypto API `AES-256-GCM`, unique 96-bit IV per file, header+metadata authenticated via AAD, CSPRNG only |
| Key Handling | Raw keys never sent to server, never stored in `localStorage`, never logged |
| Upload Isolation | Server-generated UUID filenames (`<uuid>.tmp`), canonical path normalization + `startsWith(rootDir)` guard, max size limit |
| API Hardening | Jakarta Validation, RateLimitFilter (RPM limits + stricter AI limit), CORS allowlist, security headers (`nosniff`, `DENY`, HSTS, Referrer-Policy) |
| RAG Safety | Untrusted retrieved text wrapped in `<retrieved_evidence>`, system prompt forbids following directives inside evidence, zero tool/execution access |
| Error Handling | Safe JSON errors; no stack traces or SQL details leaked to clients |

## Residual Risks & Honest Disclosures
- JavaScript cannot guarantee physical memory zeroization of transient cryptographic buffers.
- Ordinary application audit logs stored in MySQL are **not** cryptographically tamper-proof hardware audit trails.
- Browser-based deletion or logical overwrite does not touch hidden flash blocks on SSD/NVMe/USB/SD media.
