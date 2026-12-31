# AGENTS.md — Project context for AI assistants

> Read this first. It is the single source of truth for any AI tool (Claude, Codex, Cursor, Copilot, Gemini…).
> Keep it short and current. Deep details live in [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md).

## What this is
**Kasoti** ("examination" in Marathi) — full-stack quiz platform.
Teachers create/publish/grade quizzes; students take them (one attempt each) under AI proctoring; admins manage users and stats.
Roles: `STUDENT`, `TEACHER`, `ADMIN`.

## Architecture (3 services + DB)
| Service | Tech | Port | Folder |
|---|---|---|---|
| Frontend SPA | React 18 (CRA / react-scripts), Tailwind, Axios, react-router 6, recharts, framer-motion | 3000 | `frontend/` |
| Backend API | Java 21, Spring Boot 3.2.1, Spring Security + JWT (jjwt 0.12.3), JPA, Lombok, springdoc (Swagger) | 8080 | `backend/` |
| AI proctor | Python Flask, OpenCV, MediaPipe, YOLOv8n (`yolov8n.pt`) | 5000 | `ai-proctor/` |
| Database | PostgreSQL 15, db name `quiz-app` | 5432 | — |

Flow: Browser → backend (`Authorization: Bearer <JWT>`) → Postgres.
Proctoring: the frontend (`hooks/useProctoring.js`) sends a webcam frame every 5s to the **backend** `/api/proctoring/*` → `ProctoringService` calls the Flask `POST /detect` at `proctor.ai.url`. The frontend never calls Flask directly.

## Key paths
- Backend package: `backend/src/main/java/com/tukaram/kasoti/` → `config/ controller/ dto/ exception/ model/ repository/ security/ service/`
- Backend config: `backend/src/main/resources/application.properties` + profiles `application-{dev,test,prod}.properties` (everything can be set with env vars)
- Deployment: `azure/` (Bicep `main.bicep`, `deploy.sh`, README): Static Web Apps (frontend), Container Apps (backend + AI), PostgreSQL Flexible, Azure Files for uploads
- Tests: backend `backend/src/test/java/com/tukaram/kasoti/` (controller/security/service), frontend `frontend/src/__tests__/`; runners in `scripts/` (`test-all`, `test-backend`, `test-frontend`, `.sh` and `.ps1`)
- Frontend: `frontend/src/` → `api/index.js` (single Axios instance, all API calls), `context/` (auth), `hooks/` (`useProctoring`, `useFullScreen`), `components/`, `pages/<Page>/`
- API docs: `backend/docs/FRONTEND_API_DOCUMENTATION.md`, Swagger UI when the backend runs
- Seed script: `scripts/seed-quizzes.js` (needs the backend running on :8080)

## Domain model
`User`, `Quiz` (`QuizStatus` lifecycle), `Question` (`QuestionType`: MCQ, MSQ, TRUE_FALSE, DESCRIPTIVE), `QuizAttempt` (unique `user_id + quiz_id` = one attempt), `Answer` (`EvaluationStatus`: objective questions are graded automatically, descriptive ones by the teacher), `ProctorSession`, `ProctorViolation` (`ViolationType`, `ProctoringStatus`).

## How to run
```bash
# DB + all services together
docker compose up --build

# Tests
bash scripts/test-all.sh            # or .\scripts\test-all.ps1

# Or locally:
cd backend  && ./mvnw spring-boot:run           # needs Postgres running
cd frontend && npm install && npm start          # proxies to :8080
cd ai-proctor && .\venv\Scripts\python.exe app.py   # Windows venv
```
Env vars: `DB_URL`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET` (≥256-bit), `JWT_EXPIRATION`, `SERVER_PORT`, `PROCTOR_AI_URL` (default `http://localhost:5000`), `PROCTOR_WARNING_LIMIT` (default 3), `CORS_ALLOWED_ORIGINS`.
Email (password reset): `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT`, `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD`, `MAIL_FROM`. Without a host no email is sent; the dev profile logs the reset token instead.

## Conventions
- Backend: controller → service → repository. Use DTOs in `dto/` and never return entities. Throw the custom exceptions in `exception/` (handled by `GlobalExceptionHandler`). Put question-type validation in `QuestionValidator`.
- Schema changes go through Flyway migrations in `backend/src/main/resources/db/migration/V<n>__*.sql` (`V1__baseline.sql` is the baseline; prod runs `ddl-auto=validate`).
- Security: keep the IDOR checks (users access only their own data), `@JsonIgnore` on passwords, CSV formula-injection escaping, rate limiting and login lockout.
- Auth state lives in the DB, not memory (multiple replicas): login lockouts (`login_attempt`, per username + IP) and reset tokens (`password_reset_token`, SHA-256 hash only). JWTs carry `ver` = `User.tokenVersion`; bump it to log a user out everywhere (done on password change/reset).
- Teacher endpoints return `TeacherQuizDTO` (with answer key); student/public endpoints return `QuizDTO` (no answers). Never mix them.
- Frontend: every HTTP call goes through `src/api/index.js`. On a 401 the client fires an `auth:expired` DOM event, which `AuthContext` handles. Pages are lazy-loaded. Use Tailwind for styling.
- The quiz-taking flow uses `FullScreenGuard` and proctoring. Tab switches and fullscreen exits are reported as client violations, and the attempt ends once the warning limit is reached.
- Working platform: Windows (PowerShell / Git Bash).

## Gotchas
- Do not commit `node_modules/`, `frontend/build/`, `frontend/coverage/`, `backend/target/`, `ai-proctor/venv/`, `backend/uploads/` (student webcam frames), or `.env` (only `.env.example` is committed). See `.gitignore`.
- `docker-compose.yml` holds placeholder secrets. Never use them in production.

## Current status / work log
<!-- UPDATE THIS SECTION at the end of each work session (or ask the AI to). Newest first. -->
- 2026-12-31: Frontend redesign committed (`fdcdc80`); Jest tests green (38/38). Added pre-launch fixes: S6 (disable Swagger in prod), S7 (CSP/HSTS/X-Frame-Options headers), R5 (readiness/startup probes in Bicep), S12 (generic 500 error in Flask `/detect`), plus `ai-proctor` unit tests.
- 2026-12-01 (PR #1): dev/test/prod profiles, Azure deployment, backend + frontend test suites, proctoring images stored on disk.
- 2026-12: Docker + deployment configs added. AI proctoring integrated (backend ↔ Flask), quiz status management, fullscreen guard, analytics pages.
- **Next / open tasks:**
  - Validate `clientViolationType` allowlist (`TAB_SWITCH`, `FULLSCREEN_EXIT`) in `ProctoringService.analyzeFrame` (currently accepts `OK`/`SYSTEM_ERROR`).
  - Return a DTO instead of raw `ProctorSession` entity from `ProctoringController.startSession` (nested `Quiz.questions` exposes answer keys).
  - Add backend unit tests for `ProctoringService` / `ProctoringController`, plus `docs/DEVOPS_REVIEW.md` items `P3`, `P4`, `P5`, `S5`, `S10`.
