# Deployment Guide

## Environment Variables
See `.env.example` for placeholder definitions. Never commit real credentials.

### Backend (`application-prod.yml`)
- `SPRING_PROFILES_ACTIVE=prod`
- `DB_URL` — Managed MySQL 8.0 JDBC URL
- `DB_USERNAME` / `DB_PASSWORD`
- `JWT_SECRET` — Minimum 64 high-entropy characters
- `CORS_ALLOWED_ORIGINS` — Exact deployed frontend origin (e.g., `https://your-app.vercel.app`)
- `GEMINI_API_KEY` — Backend-only Google AI Studio API key (optional)
- `APP_STORAGE_DIR` — Isolated temp directory

### Frontend (Vercel / Cloudflare Pages)
- `VITE_API_BASE_URL` — Deployed backend API base URL (e.g., `https://your-api.example.com/api`)
- `VITE_MAX_FILE_SIZE_MB` — Default `25`
- SPA routing rewrite is pre-configured in `frontend/vercel.json`.

## Build Commands

### Backend Docker Container
```powershell
cd c:\Users\SMART\Desktop\Secure\backend
docker build -t securefilewiper-backend:1.0.0 .
```

### Frontend Production Build
```powershell
cd c:\Users\SMART\Desktop\Secure\frontend
npm run build
```

## Important Free-Tier Caveats
- Many free-tier Java PaaS hosts use **ephemeral local filesystems**. Files uploaded to temporary server storage vanish on container restart/scale-to-zero. For persistent temp uploads in production, mount a persistent volume or swap `FileStorageService` to S3/R2 object storage.
- Browser-based AES-256-GCM encryption/decryption works 100% client-side regardless of backend storage durability.
- Verify current free-tier limits for your chosen host (Render, Railway, Fly.io, TiDB/Aiven MySQL) before production use.
