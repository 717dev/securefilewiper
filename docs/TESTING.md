# Testing Guide & Verification Matrix

## Run Automated Tests (Windows PowerShell)

### Backend (JUnit 5 + Spring Boot Test + H2)
```powershell
cd c:\Users\SMART\Desktop\Secure\backend
.\mvnw.cmd test
```

### Frontend (Vitest + React Testing Library)
```powershell
cd c:\Users\SMART\Desktop\Secure\frontend
npm test
npm run build
```

## Covered Test Suites

### 1. Web Crypto (`frontend/src/test/sfwCrypto.test.ts`)
- Exact byte-for-byte round-trip across:
  - TXT, PDF, JPG, PNG, DOCX, ZIP, and empty (0-byte) files
- Unique random 96-bit IV verification across repeated encryptions
- Wrong key rejection
- Modified ciphertext / GCM tag rejection
- Tampered JSON metadata header rejection (via AAD)
- Invalid magic header rejection
- `.sfwkey` JSON recovery format compatibility

### 2. Frontend UI (`frontend/src/test/AppComponents.test.tsx`)
- `ConfirmDialog` renders honest non-verification warning
- `LoginPage` renders zero-knowledge security notice and accessible controls

### 3. Backend Unit Tests
- `FileStorageServiceTest`: path traversal blocking, filename sanitization, empty file rejection, temp cleanup, disposable overwrite demo
- `SanitizationGuidanceEngineTest`: NVMe Sanitize + wear leveling rules, external USB bridge warning, method catalog

### 4. Backend Integration Test (`SecureFileWiperIntegrationTest`)
- 401 enforcement on protected endpoints
- Registration & login JWT issuance
- Temp upload, ownership isolation (User B blocked from User A's files), controlled cleanup
- PDF report generation & `%PDF` binary download check
- Client encryption operation recording & live dashboard stats
- RAG retrieval with citations + destructive-action guardrail
- Audit trail persistence check
