# Kasoti — Deployment Plan (Azure)

Target: Static Web Apps (frontend) + Container Apps (backend, AI) + PostgreSQL Flexible + Azure Files.
Tooling already in repo: `azure/deploy.sh` (first deploy), `.github/workflows/azure-deploy.yml` (every later deploy).
Estimated cost: ~$125–165/month at 1 replica each (see `azure/README.md`). AI autoscaling up to 5 replicas adds ~$80/month per extra replica while it runs.

---

## Phase 0 — Decisions (before anything is created)

| Decision | Options | Recommendation |
|---|---|---|
| **DB network (S4)** | A) Private networking (VNet) · B) Public + SSL + strong password | Postgres **cannot switch from public to private access later** without being recreated and having its data moved. You have no deployment yet, so A costs the least now. If you want to launch fast, B is acceptable for a pilot. |
| Region | `centralindia` (default) | Keep it, unless your students are elsewhere |
| Email (password reset) | SMTP provider or none | Without SMTP, password reset doesn't work. Pick a provider (e.g. SendGrid) before launch. |
| Launch size | Pilot (one class) or full launch | **Pilot first** (Phase 5) |

## Phase 1 — Prepare the code (1 day)

1. Install the **Azure CLI** (it isn't on this machine) and run `az login`. Also needed: Git Bash, Node 20, openssl.
2. **Commit all work on a branch.** `deploy.sh` tags images with the git commit, and `az acr build` uploads the working tree, so uncommitted changes would ship under the wrong tag.
   `git checkout -b release/v1` → commit → PR → CI must be green → merge.
3. Small go-live fixes from `DEVOPS_REVIEW.md`, worth doing before launch:
   - **S6**: turn off Swagger in prod (`springdoc.api-docs.enabled=false`, `springdoc.swagger-ui.enabled=false` in `application-prod.properties`). Also remove the Swagger line from `deploy.sh`'s output.
   - **R5**: add readiness probes (backend `/api/health`, AI `/health`) and a startup probe for the AI app.
   - **S7**: add CSP, HSTS and `X-Frame-Options` to `frontend/public/staticwebapp.config.json`.
4. If you chose Phase 0 option A, change `main.bicep` to use a VNet: a Container Apps environment with an infrastructure subnet, Postgres with private access, and a private DNS zone.

## Phase 2 — First deployment (~30–45 min, mostly waiting)

```bash
# from the repo root, in Git Bash
# optional: put MAIL_HOST / MAIL_USERNAME / MAIL_PASSWORD / MAIL_FROM in azure/.secrets.env first
bash azure/deploy.sh
```
What it does: registers resource providers → generates secrets into `azure/.secrets.env` → creates ACR → builds both images → deploys the Bicep → builds and uploads the frontend.
On a new database, Flyway creates the schema (V1) automatically.

**Right after:**
- Copy `azure/.secrets.env` to a password manager. It holds every production secret and is git-ignored, so it exists only on this machine.
- Log in as `admin` with `ADMIN_PASSWORD` from that file.

## Phase 3 — Continuous deployment (30 min)

Following `.github/workflows/azure-deploy.yml`:
- **Secrets:** `AZURE_CREDENTIALS` (`az ad sp create-for-rbac --role contributor --scopes /subscriptions/<id>/resourceGroups/kasoti-rg --sdk-auth`), `SWA_DEPLOYMENT_TOKEN`.
- **Variables:** `AZURE_RESOURCE_GROUP=kasoti-rg`, `ACR_NAME` (from `.secrets.env`), `BACKEND_URL` (printed by `deploy.sh`).
- Add a **branch protection** rule on `main`: require a PR and passing `Tests`.

From then on, every merge to `main` runs the tests, then deploys only the parts that changed.

## Phase 4 — Verify (1 hour)

| Check | Pass if |
|---|---|
| `GET <backend>/api/health` | 200 |
| Frontend loads, deep link (e.g. `/dashboard`) works | No 404 |
| Register a student and a teacher; log in; log out | OK |
| Teacher: create, publish and close a quiz (MCQ/MSQ/TF/descriptive) | OK |
| Student: take a quiz in fullscreen with the webcam on | Frames analysed, no `SYSTEM_ERROR` in the violation log |
| Tab switch / fullscreen exit, 3 times | Attempt terminated |
| Teacher grades a descriptive answer; CSV export | OK, and the CSV opens safely |
| Password reset email (if SMTP is set) | Email arrives |
| Calling the API from another origin (`curl -H "Origin: https://evil.com"`) | No `Access-Control-Allow-Origin` in the response |
| Container logs (`az containerapp logs show -n kasoti-backend -g kasoti-rg --follow`) | No errors at startup |

## Phase 5 — Load test and pilot (1 week)

1. **Load test** the proctoring path with k6: N virtual students, each sending `/api/proctoring/analyze` every 5s with a real ~50 KB frame.
   Goal: p95 < 2s, no 5xx, AI replicas scale out. This sets the real `aiMaxReplicas` and confirms the 10–30 students per replica estimate.
2. **Pilot** with one real class. Watch the logs and the violation log for false positives (NO_FACE, FACE_MISMATCH).
3. **Test a backup restore once:** `az postgres flexible-server restore` to a new server, check the data, then delete it.

## Phase 6 — Go live

- Before a big exam, raise the AI app's `minReplicas` so it doesn't scale from cold during the exam.
- Optional custom domain: see `azure/README.md`. Add it to `extraCorsOrigins`.

### Rollback
| What broke | Do |
|---|---|
| Backend / AI image | `az containerapp update -n kasoti-backend -g kasoti-rg --image <acr>.azurecr.io/kasoti-backend:<previous-sha>` |
| Frontend | Revert the commit on `main`; CI redeploys |
| Bad data or a bad migration | Postgres point-in-time restore (7-day retention) to a new server, then point `DB_URL` at it |

A new backend revision that fails its startup probe (e.g. Flyway or schema validation fails) never receives traffic. The previous revision keeps serving.

## Phase 7 — After launch (backlog from `DEVOPS_REVIEW.md`)

Priority order:
1. **R8** monitoring: App Insights plus alerts on 5xx, latency, DB CPU and restarts.
2. **S5** rate limiting stored in the DB.
3. **S10** cleanup of old webcam images.
4. **P3/P4/P5**: AI call outside the transaction, token-version cache, foreign-key indexes.
5. **S8/S9**: managed identity for ACR, GitHub OIDC login, Key Vault.
6. **R4**: higher DB tier and HA once usage grows.

**Rule from now on:** every entity change needs a new `backend/src/main/resources/db/migration/V<n>__*.sql`. Otherwise the new backend revision fails its startup check and never takes traffic.
