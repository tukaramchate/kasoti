# Kasoti — DevOps Review Before Deployment

Scope: existing features only. Priority: 🔴 fix before go-live · 🟠 fix soon · 🟢 nice to have.

## 1. Security

| # | Pri | Issue | Where | Fix |
|---|---|---|---|---|
| S1 | 🔴 | Default admin password `Admin@123` is used when `ADMIN_PASSWORD` is unset. Two admin accounts (`admin`, `superadmin`) get it. | `config/DataInitializer.java:30` | In `prod`, fail startup if `ADMIN_PASSWORD` is missing. Create one admin only. |
| S2 | 🔴 | Compose sets `CORS_ALLOWED_ORIGINS=*` together with `allowCredentials(true)`, so any site can call the API. | `docker-compose.yml`, `SecurityConfig.corsConfigurationSource` | List exact origins. Load the localhost origins only in `dev`. |
| S3 | 🔴 | Compose has hardcoded DB/JWT secrets and exposes Postgres `5432` and AI `5000` on the host. | `docker-compose.yml` | Read secrets from `.env`. Remove the `ports:` entries for `db` and `ai-proctor`. |
| S4 | 🔴 | Postgres firewall rule `0.0.0.0–0.0.0.0` allows **all Azure services from any tenant**. | `azure/main.bicep:125` | Use VNet integration with private access, or at least strong creds + `require_secure_transport`. |
| S5 | 🟠 | Rate limiting is in memory, so each replica (up to 3) keeps its own counter. It is keyed by `getRemoteAddr()`, which `forward-headers-strategy=framework` takes from a client-spoofable `X-Forwarded-For`. | `security/RateLimitFilter.java` | Store counters in the DB (like `login_attempt`) or use Bucket4j + Postgres/Redis. Trust only the IP that ACA appends (the last hop). |
| S6 | 🟠 | Swagger UI and `/v3/api-docs` are public in prod. | `SecurityConfig` | Set `springdoc.api-docs.enabled=false` and `springdoc.swagger-ui.enabled=false` in `application-prod.properties`. |
| S7 | 🟠 | The JWT is stored in `localStorage`, so any XSS can steal it. The frontend sends no CSP or HSTS. | `api/index.js:16`, `staticwebapp.config.json` | Add `Content-Security-Policy`, `Strict-Transport-Security` and `X-Frame-Options: DENY` to `globalHeaders`. |
| S8 | 🟠 | ACR uses the admin username/password (`acr.listCredentials()`). CI uses a long-lived SP secret (`AZURE_CREDENTIALS`). | `main.bicep`, `azure-deploy.yml` | Pull images with a managed identity (AcrPull). Log in from CI with GitHub OIDC (federated credentials). |
| S9 | 🟠 | Secrets are plain Container App secrets, with no rotation. | `main.bicep` | Move them to Key Vault and reference them with `keyVaultUrl` + managed identity. |
| S10 | 🟠 | Webcam face images (biometric data) are kept forever, with no retention policy. | `FileStorageService`, Azure Files | Add a scheduled cleanup (e.g. delete after N days) and document it in a privacy notice. |
| S11 | 🟢 | All containers run as root. | All 3 `Dockerfile`s | Add a non-root `USER`. |
| S12 | 🟢 | The AI `/detect` endpoint returns `str(e)` to callers. Ingress is internal, so the risk is low. | `ai-proctor/app.py` | Return a generic error and log the detail. |

## 2. Reliability / Deployment

| # | Pri | Issue | Fix |
|---|---|---|---|
| R1 | 🔴 | Deploys are **not gated by tests**. `azure-deploy.yml` runs on every push to `main`, separately from `tests.yml`. | Trigger the deploy with `workflow_run` on a successful test run, or run the tests as a `needs:` job. Add a branch protection rule. |
| R2 | 🔴 | `RestTemplate` has **no timeouts**. If the AI service hangs, Tomcat threads block and the whole API goes down. | Build it with `RestTemplateBuilder`: connect timeout 2s, read timeout 10s. Treat a timeout as "no violation" so students aren't punished. |
| R3 | 🔴 | `ddl-auto=update` in prod. It cannot drop or rename columns, can make destructive or partial changes, and several replicas starting at once race on schema changes. | Use Flyway with a baseline from the current schema and set `ddl-auto=validate` in prod. |
| R4 | 🟠 | Postgres is Burstable, has no HA, keeps backups 7 days, and has no geo-backup. | Fine for a pilot. For real exams use a General Purpose tier, zone-redundant HA and 14–35 day backups. |
| R5 | 🟠 | There are no readiness probes and the AI app has no startup probe. The model loads slowly (YOLO + MediaPipe), so traffic arrives before it is ready. | Add `Readiness` probes to both apps and a `Startup` probe to the AI app. |
| R6 | 🟠 | Compose `depends_on` has no healthcheck, so the backend can start before Postgres is ready. | Add a `pg_isready` healthcheck and `condition: service_healthy`. |
| R7 | 🟠 | There is no rollback path. Revisions are single, and `:latest` is also pushed. | Use multiple-revision mode with traffic splitting, or record the previous SHA. Never deploy `:latest`. Bicep's default `imageTag='latest'` should be the SHA. |
| R8 | 🟠 | There is no observability: no Actuator, no metrics, no App Insights, and the log pattern has no request or user ID. | Add `spring-boot-starter-actuator` (health/readiness), the App Insights Java agent or OpenTelemetry, and alerts on 5xx, latency and DB CPU. |
| R9 | 🟢 | Azure Files SMB for uploads is slow and share-locked. | Use Blob Storage with managed identity. |
| R10 | 🟢 | Build artifacts are in the working tree (`backend/compile_out.txt`, `target/`, `uploads/`). | Check `.gitignore` and `.dockerignore` so none of them reach images or commits. |

## 3. Performance / Scalability

| # | Pri | Issue | Fix |
|---|---|---|---|
| P1 | 🔴 | **Proctoring capacity is the bottleneck.** Each student sends one frame every 5s. The AI app runs 2 sync gunicorn workers and at most 2 replicas, about 4 concurrent inferences (~0.3–1s each on CPU), so it serves roughly **20–60 concurrent students**. | Load-test (k6/JMeter) with realistic frames. Scale on HTTP concurrency (`http` scale rule) and raise `maxReplicas`. Tune `GUNICORN_WORKERS` to the vCPU count. |
| P2 | 🟠 | Frames are full-size JPEG q0.7 base64 inside JSON, decoded by the backend, re-encoded, then sent to the AI service. The reference image is read from disk and re-encoded on **every** frame. | Downscale on the client (e.g. 320×240, q0.6). Cache the reference image bytes per session. Lower the 10MB request limit to ~1MB. |
| P3 | 🟠 | The backend blocks a Tomcat thread for the whole AI call **inside `@Transactional`**, holding a DB connection (Hikari default pool = 10). | Make the AI call outside the transaction, then open a short transaction to save the result. Set `spring.datasource.hikari.maximum-pool-size` explicitly. |
| P4 | 🟠 | `JwtAuthFilter` runs a DB query (`findTokenVersionById`) on **every request**. | Add a short TTL cache (Caffeine, 30–60s) and evict it on password change. |
| P5 | 🟠 | Postgres does not index foreign keys automatically. `answer.attempt_id`, `proctor_violation.session_id`, `question.quiz_id` and `quiz.created_by_id` have no indexes. | Add `@Index` on these columns (or create them in Flyway). |
| P6 | 🟢 | Backend 1 vCPU/2Gi with `MaxRAMPercentage=75` works. JVM start is slow. | Consider CDS/AppCDS, or keep `minReplicas: 1` (already set). |

## 4. Go-live checklist (minimum)
1. S1–S4, R1–R3, P1 fixed.
2. `JWT_SECRET` ≥ 64 random bytes, and `ADMIN_PASSWORD` set in Key Vault.
3. Load test: target concurrent students × 1 frame/5s, p95 < 2s, no 5xx.
4. Backup **restore** tested once.
5. Alerts configured: 5xx rate, AI latency, DB CPU/storage, container restarts.
