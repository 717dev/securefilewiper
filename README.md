# SecureFileWiper

**AI-Assisted Secure Data Management & File Encryption Platform**

SecureFileWiper is a full-stack cybersecurity platform built with **Java 21 + Spring Boot 3.5 + Spring AI + MySQL 8** and **React + TypeScript + Vite + Tailwind CSS**.

It combines **zero-knowledge browser-based AES-256-GCM file encryption** (via the Web Crypto API), permission-gated file workflows, controlled server-side temporary file cleanup, honest audit logging, downloadable PDF operation reports, a deterministic storage sanitization guidance engine, and a **Spring AI + Google Gemini RAG Security Assistant**.

> **Security Honesty Notice**: Normal file deletion, quick formatting, and browser-based logical overwriting do **not** guarantee permanent physical data erasure—especially on SSDs, NVMe drives, USB flash drives, and SD cards due to wear leveling, FTL remapping, overprovisioning, snapshots, and journaling. SecureFileWiper never claims "100% permanently erased" without independently verified media sanitization.

---

## Key Features

- **Browser-Based AES-256-GCM Encryption & Decryption** (`SFW1` documented binary format, unique 12-byte random IV per operation, raw keys never sent to server or stored in `localStorage`).
- **File Manager** with drag-and-drop, SHA-256 hashing, metadata inspection, search/filtering, and clear separation between **Local Device**, **Server Storage**, and **Downloaded Encrypted Copy**.
- **Permission-Based Local File Operations** using File API / File System Access API with feature detection and graceful fallbacks.
- **Secure Delete Module** separating controlled server temp-file cleanup, browser-supported logical deletion, disposable test-file logical overwrite demo, and real media sanitization guidance.
- **Deterministic Storage Sanitization Guidance Engine** (HDD, SATA SSD, NVMe SSD, USB, SD Card, External HDD/SSD) with user-provided capability labeling.
- **AI + RAG Security Assistant** powered by Spring AI, `SimpleVectorStore`, and Google Gemini, grounded in curated trusted sources (NIST SP 800-88, ATA/NVMe docs, OWASP, Web Crypto) with citations and prompt-injection defenses.
- **Operation History & Audit Logs** backed by MySQL with pagination, search, and filtering.
- **Downloadable PDF Reports** generated server-side via OpenPDF with accurate, non-misleading wording.
- **Authentication & RBAC** using BCrypt password hashing, JWT in HttpOnly cookies (plus Bearer token support), Spring Security, and ownership validation.

---

## Quick Start (Windows PowerShell)

### Prerequisites
- Java 21 LTS
- Node.js 20+ and npm
- MySQL 8.0 running locally
- (Optional) Google Gemini API key from Google AI Studio for live LLM synthesis

### 1. Create Database
```powershell
& "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p -e "CREATE DATABASE IF NOT EXISTS securefilewiper CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

### 2. Configure Environment Variables
Copy `.env.example` values into your shell session (never commit secrets):
```powershell
$env:DB_URL = "jdbc:mysql://localhost:3306/securefilewiper?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "your_mysql_password"
$env:JWT_SECRET = "change-this-to-a-long-random-base64-secret-at-least-64-chars"
$env:GEMINI_API_KEY = "your_gemini_api_key_optional"
```

### 3. Run Backend
```powershell
cd c:\Users\SMART\Desktop\Secure\backend
.\mvnw.cmd spring-boot:run
```
Backend runs at `http://localhost:8080`. Health check: `GET /api/health`.

### 4. Run Frontend
```powershell
cd c:\Users\SMART\Desktop\Secure\frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:5173` (proxies `/api` to `http://localhost:8080`).

---

## Documentation

| Document | Purpose |
|---|---|
| [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md) | Phased engineering plan and progress tracker |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System architecture & Mermaid diagrams |
| [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md) | REST API endpoints, DTOs, and status codes |
| [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md) | MySQL schema, tables, indexes, and ER diagram |
| [docs/SECURITY.md](docs/SECURITY.md) | Threat model, Web Crypto guarantees, and controls |
| [docs/RAG_PIPELINE.md](docs/RAG_PIPELINE.md) | Spring AI RAG architecture, sources, and anti-injection |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Production deployment guide & free-tier caveats |
| [docs/TESTING.md](docs/TESTING.md) | Test strategy, crypto matrix, and commands |
| [docs/LIMITATIONS.md](docs/LIMITATIONS.md) | Honest limitations of browser/web sanitization |

---

## License
MIT (for portfolio and educational demonstration).
