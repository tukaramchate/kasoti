<div align="center">

<img src="frontend/public/assets/kasoti-logo.png" alt="Kasoti logo" width="96" />

# Kasoti

**An online examination platform with AI-powered proctoring.**

Teachers build and publish quizzes. Students take them under webcam proctoring. Admins run the whole system.

[![Tests](https://github.com/tukaramchate/kasoti/actions/workflows/tests.yml/badge.svg)](https://github.com/tukaramchate/kasoti/actions/workflows/tests.yml)
[![Deploy to Azure](https://github.com/tukaramchate/kasoti/actions/workflows/azure-deploy.yml/badge.svg)](https://github.com/tukaramchate/kasoti/actions/workflows/azure-deploy.yml)
![Java](https://img.shields.io/badge/Java-21-orange?logo=openjdk)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.2-6DB33F?logo=springboot&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Python](https://img.shields.io/badge/Python-3.10-3776AB?logo=python&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-4169E1?logo=postgresql&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-yellow)

[Features](#features) ·
[Architecture](#architecture) ·
[Quick start](#quick-start) ·
[Configuration](#configuration) ·
[Testing](#testing) ·
[Deployment](#deployment) ·
[API](#api-overview) ·
[Contributing](#contributing)

</div>

---

*Kasoti* (कसोटी) means **"test" or "examination"** in Marathi.

## Features

### For students
- Browse and search published quizzes by category, difficulty and tags.
- Take timed quizzes with four question types: **MCQ, MSQ, True/False and Descriptive**.
- See scores straight away. Descriptive answers are graded later by a teacher.
- Compare results on per-quiz **leaderboards** and track progress on a profile page.

### For teachers
- Create, edit, publish and close quizzes, and share them with a link.
- Use negative marking, time limits and question randomisation.
- Grade descriptive answers manually with comments.
- View **analytics** for each quiz and each question.
- Export quizzes (JSON) and attempt reports (CSV).
- Review **proctoring violation logs** with captured evidence frames.

### For admins
- Manage users: view them, change roles and delete accounts.
- See statistics for the whole system.

### AI proctoring
| Check | How it works |
|---|---|
| No face / multiple people | MediaPipe face detection |
| Phone in frame | YOLOv8n object detection |
| Different person | Face landmarks compared with a reference face captured at exam start |
| Tab switch / leaving fullscreen | Browser events and a fullscreen guard |

The exam ends automatically after a set number of warnings. The limit is set with `PROCTOR_WARNING_LIMIT` and defaults to 3.

### Security
- Stateless JWT authentication, and the server refuses to start with a weak or missing signing secret.
- Role-based access control: `STUDENT`, `TEACHER`, `ADMIN`.
- Passwords hashed with BCrypt, strong passwords enforced, and accounts locked after repeated failed logins.
- Rate limiting per IP on authentication endpoints.
- Users can't make themselves ADMIN or TEACHER when signing up.
- Protection against IDOR (accessing other users' data by changing an ID) and against formula injection in CSV exports.
- The production profile has no fallback secrets, so every secret must come from an environment variable.

## Architecture

```
                ┌───────────────────────────────┐
                │   React 18 SPA (Tailwind)     │
                │   Webcam capture · Fullscreen │
                └───────────────┬───────────────┘
                                │ REST + JWT
                ┌───────────────▼───────────────┐
                │   Spring Boot 3.2 API         │
                │   Security · JPA · Validation │
                └──────┬─────────────────┬──────┘
          JDBC (SSL)   │                 │  HTTP (internal)
       ┌───────────────▼──┐     ┌────────▼──────────────────┐
       │  PostgreSQL 15   │     │  AI Proctor (Flask)       │
       └──────────────────┘     │  MediaPipe · YOLOv8 · CV2 │
                                └───────────────────────────┘
       Proctoring images → local disk / Azure Files
```

| Layer | Stack |
|---|---|
| **Frontend** | React 18, React Router 6, Tailwind CSS, Axios, React Hook Form, Recharts, Framer Motion |
| **Backend** | Java 21, Spring Boot 3.2, Spring Security, Spring Data JPA, jjwt 0.12, Lombok, springdoc-openapi |
| **AI service** | Python 3.10, Flask, Gunicorn, MediaPipe, Ultralytics YOLOv8, OpenCV |
| **Database** | PostgreSQL 15 (H2 in-memory for tests) |
| **Infrastructure** | Docker, Azure Container Apps, Azure Static Web Apps, Bicep, GitHub Actions |

## Project structure

```
kasoti/
├── backend/                  Spring Boot REST API
│   ├── src/main/java/…/      config · controller · dto · exception · model
│   │                         repository · security · service
│   ├── src/main/resources/   application{,-dev,-test,-prod}.properties
│   ├── src/test/             JUnit 5 + MockMvc tests (H2)
│   └── docs/                 API reference
├── frontend/                 React single-page app
│   ├── src/                  api · components · context · hooks · pages
│   ├── src/__tests__/        Jest + React Testing Library tests
│   └── .env.{development,test,production}
├── ai-proctor/               Flask detection microservice
├── azure/                    Bicep template, deploy script, deployment guide
├── docs/                     Technical docs, plans, reviews, architecture diagrams
├── scripts/                  Test runners (bash + PowerShell)
├── .github/workflows/        CI (tests) and CD (Azure)
└── docker-compose.yml        Full stack locally
```

## Quick start

### Option A: Docker Compose (whole stack)

```bash
git clone https://github.com/tukaramchate/kasoti.git
cd kasoti
docker compose up --build
```

| Service | URL |
|---|---|
| Backend API | http://localhost:8080 |
| Swagger UI | http://localhost:8080/swagger-ui.html |
| AI proctor | http://localhost:5000/health |

Then start the frontend as shown in Option B, step 3.

> [!WARNING]
> `docker-compose.yml` has placeholder passwords for local use only. Don't use it in production as it is.

### Option B: Run each service locally

**Prerequisites:** Java 21+, Node.js 18+, PostgreSQL 15+, and Python 3.10 if you want AI proctoring.

**1. Database**

```sql
CREATE DATABASE "quiz-app";
```

**2. Backend** (uses the `dev` profile by default)

```bash
cd backend
./mvnw spring-boot:run          # Windows: mvnw.cmd spring-boot:run
```

**3. Frontend**

```bash
cd frontend
npm install
npm start                       # http://localhost:3000
```

**4. AI proctor** (optional; without it, proctoring checks are skipped)

```bash
cd ai-proctor
python -m venv venv
venv\Scripts\activate           # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
python app.py                   # http://localhost:5000
```

**5. Sample data** (optional)

```bash
node scripts/seed-quizzes.js    # creates a teacher and sample quizzes
```

### Default accounts

When the database is empty, the backend creates two admin accounts on startup:

| Username | Password |
|---|---|
| `admin` | `Admin@123` (or the value of `ADMIN_PASSWORD`) |
| `superadmin` | same as above |

> [!IMPORTANT]
> Always set `ADMIN_PASSWORD` in any shared or deployed environment.

## Configuration

### Environments

| Environment | Backend (`SPRING_PROFILES_ACTIVE`) | Frontend (picked automatically) |
|---|---|---|
| Development | `dev` *(default)*: local Postgres, SQL logging | `npm start` uses `.env.development` |
| Testing | `test`: separate DB, rebuilt on every run | `npm test` uses `.env.test` |
| Production | `prod`: secrets must be supplied, quiet logs | `npm run build` uses `.env.production` |

### Backend environment variables

| Variable | Required in prod | Default (dev) | Description |
|---|:-:|---|---|
| `SPRING_PROFILES_ACTIVE` | ✅ | `dev` | `dev`, `test` or `prod` |
| `DB_URL` | ✅ | `jdbc:postgresql://localhost:5432/quiz-app` | JDBC URL |
| `DB_USER` | ✅ | `postgres` | Database user |
| `DB_PASSWORD` | ✅ | dev only | Database password |
| `JWT_SECRET` | ✅ | dev only | Base64 key, at least 256 bits (`openssl rand -base64 64`) |
| `JWT_EXPIRATION` | | `86400000` | Token lifetime in ms (24 h) |
| `ADMIN_PASSWORD` | ✅ | `Admin@123` | Password for the seeded admin accounts |
| `CORS_ALLOWED_ORIGINS` | ✅ | — | Comma-separated frontend origins |
| `PROCTOR_AI_URL` | | `http://localhost:5000` | AI service base URL |
| `PROCTOR_WARNING_LIMIT` | | `3` | Violations allowed before the exam is ended |
| `FILE_UPLOAD_DIR` | | `uploads/proctoring` | Where proctoring images are stored |
| `SERVER_PORT` | | `8080` | HTTP port |

### Frontend environment variables

| Variable | Description |
|---|---|
| `REACT_APP_API_URL` | Backend base URL. It's baked in at build time, so never put secrets here. |

Put machine-specific overrides in `.env.development.local` (git ignores it).

## Testing

Backend tests use an in-memory H2 database, so **you don't need PostgreSQL to run them**.

| Run | Bash | PowerShell |
|---|---|---|
| Backend | `bash scripts/test-backend.sh` | `.\scripts\test-backend.ps1` |
| Frontend | `bash scripts/test-frontend.sh` | `.\scripts\test-frontend.ps1` |
| **Both** | `bash scripts/test-all.sh` | `.\scripts\test-all.ps1` |

You can pass a filter, for example `bash scripts/test-backend.sh -Dtest=JwtTokenProviderTest` or `bash scripts/test-frontend.sh RouteGuards`.

- **Backend:** question validation, JWT handling, and auth and access-control rules tested through the full Spring Security filter chain.
- **Frontend:** route guards, the auth context, API client interceptors and core components.
- **Reports:** `backend/target/surefire-reports/` and `frontend/coverage/lcov-report/index.html`.

[`tests.yml`](.github/workflows/tests.yml) runs both suites on every push and pull request.

## Deployment

Kasoti ships with a ready-to-run **Microsoft Azure** setup:

| Component | Azure service |
|---|---|
| Frontend | Static Web Apps |
| Backend | Container Apps (public HTTPS) |
| AI proctor | Container Apps (internal only) |
| Database | PostgreSQL Flexible Server |
| Proctoring images | Azure Files |

```bash
az login
bash azure/deploy.sh
```

The script builds the images in Azure, provisions everything from [`azure/main.bicep`](azure/main.bicep), deploys the frontend and prints the URLs.

After that, [`azure-deploy.yml`](.github/workflows/azure-deploy.yml) redeploys only the changed services on each push to `main`.

See **[azure/README.md](azure/README.md)** for the full guide: CI/CD secrets, costs, logs and custom domains.

## API overview

Interactive docs are at **`/swagger-ui.html`** on a running backend. The full reference is in [backend/docs/FRONTEND_API_DOCUMENTATION.md](backend/docs/FRONTEND_API_DOCUMENTATION.md).

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register as a student |
| `POST` | `/api/auth/login` | Public | Log in and receive a JWT |
| `GET` | `/api/quizzes` | Public | List quizzes (paginated, filterable) |
| `GET` | `/api/quizzes/{id}/leaderboard` | Public | Quiz leaderboard |
| `POST` | `/api/quizzes` | Teacher | Create a quiz |
| `POST` | `/api/quizzes/{id}/submit` | Authenticated | Submit answers |
| `PUT` | `/api/quizzes/answers/{id}/evaluate` | Teacher | Grade a descriptive answer |
| `POST` | `/api/proctoring/start` · `/analyze` · `/end` | Authenticated | Proctoring session |
| `GET` | `/api/proctoring/violations/{sessionId}` | Teacher | Violation log |
| `GET` | `/api/dashboard/**` | Teacher | Teacher dashboard and analytics |
| `GET` | `/api/admin/**` | Admin | User management and system stats |
| `GET` | `/api/health` | Public | Health check |

## Roles and permissions

| Capability | Student | Teacher | Admin |
|---|:-:|:-:|:-:|
| Take quizzes, view results and leaderboards | ✅ | ✅ | ✅ |
| Create, publish and grade quizzes | | ✅ | ✅ |
| View proctoring violations | | ✅ | ✅ |
| Manage users and roles | | | ✅ |

## Documentation

- [docs/README.md](docs/README.md): documentation index
- [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md): architecture, domain model, design decisions
- [docs/kasoti-architecture.html](docs/kasoti-architecture.html): interactive architecture diagram
- [docs/DEPLOYMENT_PLAN.md](docs/DEPLOYMENT_PLAN.md): deployment plan and launch checklist
- [docs/DEVOPS_REVIEW.md](docs/DEVOPS_REVIEW.md): DevOps and security review findings
- [backend/docs/FRONTEND_API_DOCUMENTATION.md](backend/docs/FRONTEND_API_DOCUMENTATION.md): REST API reference
- [frontend/docs/FRONTEND_DOCUMENTATION.md](frontend/docs/FRONTEND_DOCUMENTATION.md): frontend guide
- [azure/README.md](azure/README.md): Azure deployment guide

## Contributing

1. Fork the repo and create a branch: `git checkout -b feature/my-change`
2. Make your changes and add tests.
3. Run `bash scripts/test-all.sh` and make sure everything passes.
4. Commit using [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `test:` …).
5. Open a pull request against `main`.

## License

Released under the MIT License.

## Author

[@tukaramchate](https://github.com/tukaramchate)
