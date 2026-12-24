# API Documentation

Base URL: `/api` (local dev proxy: `http://localhost:5173/api` → `http://localhost:8080/api`).

## Health
- `GET /api/health` — Public. Returns `{ status, application, timestamp, aiMode }`.

## Authentication (`/api/auth`)
- `POST /api/auth/register` — Public. Body: `{ username, email, fullName, password }`. Returns `201` with JWT + `UserProfileResponse` and sets HttpOnly cookie `sfw_session`.
- `POST /api/auth/login` — Public. Body: `{ identifier, password }`. Returns `200` with JWT + profile and sets HttpOnly cookie.
- `POST /api/auth/logout` — Public. Clears `sfw_session` cookie.
- `GET /api/auth/me` — Auth required. Returns current user profile.
- `PUT /api/auth/profile` — Auth required. Updates `fullName`.
- `POST /api/auth/change-password` — Auth required. Body: `{ currentPassword, newPassword }`.

## Dashboard
- `GET /api/dashboard/stats` — Auth required. Live MySQL counts + recent activity & reports.

## Files & Controlled Cleanup (`/api/files`)
- `POST /api/files/upload` — Auth required (`multipart/form-data`, part `file`). Stores copy in isolated UUID temp directory.
- `POST /api/files/disposable-demo?sizeBytes=32768` — Auth required. Creates synthetic test file for safe overwrite demo.
- `GET /api/files?page=0&size=20` — Auth required. Lists active server temp uploads owned by user.
- `GET /api/files/disposable-demo?page=0&size=20` — Auth required. Lists active disposable demo files.
- `GET /api/files/{id}` — Auth required (ownership checked).
- `DELETE /api/files/{id}` — Auth required (ownership checked). Removes server temp copy & records logical-only verification.
- `POST /api/files/{id}/overwrite-demo?passes=3` — Auth required (ownership + disposable-demo flag checked).

## Operations & Audit Logs
- `POST /api/operations` — Auth required. Records client-side operation metadata (NEVER keys/contents).
- `GET /api/operations?type=&status=&search=&page=0&size=15` — Auth required. Paginated search.
- `GET /api/operations/{id}` — Auth required (ownership checked).
- `GET /api/operations/{id}/status` — Auth required.
- `GET /api/audit-logs?type=&status=&search=&page=0&size=15` — Auth required. Paginated audit trail.

## Reports (PDF)
- `POST /api/reports` — Auth required. Body: `{ operationId, customTitle? }`.
- `GET /api/reports?page=0&size=15` — Auth required.
- `GET /api/reports/{id}` — Auth required (ownership checked).
- `GET /api/reports/{id}/download` — Auth required. Streams `application/pdf`.

## Sanitization Guidance
- `GET /api/sanitization/methods` — Public. Reference catalog of sanitization methods.
- `POST /api/sanitization/analyze` — Auth required. Deterministic Java rules engine (inputs labeled `USER_PROVIDED`).

## AI + RAG Security Assistant
- `GET /api/ai/sources` — Public. Lists ingested trusted knowledge documents & chunk counts.
- `POST /api/ai/chat` — Auth required (strictly rate-limited). Body: `{ question, storageContext? }`. Returns answer, mode, `evidenceSufficient`, `advisoryNotice`, and `citations`.

## Settings
- `GET /api/settings` — Auth required. Public runtime config & policy metadata.
