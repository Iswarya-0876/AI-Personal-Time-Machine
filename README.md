# AI Personal Time Machine

An AI-powered personal productivity, learning, memory-RAG, and future-trajectory web and Android application.

Repository: [https://github.com/Iswarya-0876/AI-Personal-Time-Machine](https://github.com/Iswarya-0876/AI-Personal-Time-Machine)

---

## Technology Stack

- **Web Frontend**: Next.js 16 (App Router, static export compatible), React 19, TypeScript, Tailwind CSS v4, Recharts, `pdfjs-dist`, Lucide Icons.
- **Mobile Packaging**: Capacitor 9 Android (`com.aiptm.mobile`) wrapping the complete 29-route Next.js application with native SplashScreen, StatusBar, and hardware back-button support.
- **Backend API**: FastAPI, Python 3.10+, Pydantic v2, SQLAlchemy 2 (asyncpg), Alembic, Argon2 password hashing, JWT authentication, OWASP security headers middleware, Structlog, Prometheus `/metrics`.
- **Database & Vector Search**: PostgreSQL 15+ with `pgvector` (`1536`-dimensional vector embeddings).
- **AI / ML Engine**:
  - **OpenRouter LLM & Embeddings** (`openai` AsyncOpenAI client targeting `https://openrouter.ai/api/v1`)
  - **Multi-Agent Coordinator** (`CoordinatorAgent` + specialized domain context agents)
  - **Semantic RAG** (`IngestionService`, `MemoryChunkingService`, `RetrievalService`, `RAGService`)
  - **Dataset-Backed Ridge Regression Predictors** (`DatasetPredictor`, `ExplainableAIEngine`) trained on `Dataset/AI_Personal_Time_Machine_Master_Dataset.csv` with held-out MAE/R² validation gates and no fabricated confidence percentages.

> **Deployment Note on Streamlit:** This application is a full-stack Next.js + FastAPI + PostgreSQL/pgvector platform, not a Streamlit app. Deploy the frontend on **Vercel** and the FastAPI backend + PostgreSQL (`pgvector`) on **Render** (or Docker/Railway). See [`DEPLOYMENT.md`](./DEPLOYMENT.md).

---

## Architecture & Project Structure

```text
AI-Personal-Time-Machine/
├── app/                     # Root Next.js App Router frontend (29 routes)
├── components/              # Shared React UI components (including BackendUrlConfig)
├── lib/api.ts               # Centralized API client, auth token sync, workspace persistence
├── public/                  # Static assets + pdf.worker.min.mjs
├── capacitor.config.ts      # Capacitor config (webDir: "out", com.aiptm.mobile)
├── android/                 # Native Android Gradle project (debug & release APK)
├── backend/
│   ├── app/
│   │   ├── ai/              # OpenRouter LLM, embeddings, agents, dataset predictors, XAI
│   │   ├── api/v1/          # /auth, /users, /ai, /ingestion, /workspace routers
│   │   ├── core/            # Settings, JWT/Argon2 security, OWASP middleware, metrics
│   │   ├── db/              # Async SQLAlchemy engine/session & base metadata
│   │   ├── domain/          # User, Role, Memory, MemoryChunk, AIInteraction, EvaluationMetric, AuditLog
│   │   ├── schemas/         # Pydantic request/response schemas
│   │   └── services/        # Memory, chunking, RAG retrieval, ingestion, AI interaction logs
│   ├── alembic/             # Database schema migrations (including pgvector extension)
│   ├── tests/               # Pytest unit & API integration tests
│   └── requirements.txt
├── Dataset/                 # Training CSV used by dataset-backed predictors
├── docker-compose.yml       # Local pgvector DB + Redis + Backend + Frontend stack
├── render.yaml              # Render deployment blueprint (FastAPI + PostgreSQL)
├── vercel.json              # Vercel static export configuration for Next.js frontend
├── .env.example             # Environment variable template (no real secrets)
├── DEPLOYMENT.md            # Step-by-step production deployment guide
└── README.md
```

---

## Features & All 29 Frontend Routes

| Category | Routes |
|---|---|
| **Public & Auth** | `/`, `/login`, `/register`, `/signup`, `/forgot-password`, `/onboarding` |
| **Core Workspace** | `/dashboard`, `/goals`, `/planner`, `/analytics`, `/profile`, `/profile-data`, `/settings` |
| **AI & RAG** | `/assistant`, `/insights`, `/documents`, `/memories`, `/future`, `/predictions` |
| **Learning & Career** | `/learning`, `/roadmap`, `/notes`, `/flashcards`, `/quiz`, `/career`, `/interview` |

- **PostgreSQL Persistence**: User accounts, extended onboarding/prediction profiles, personal memories + vector chunks, AI interaction logs, and all user workspace collections (`goals_tasks`, `planner_tasks`, `study_notes`, `flashcard_sets`, `study_roadmaps`, `career_roadmaps`, `quiz_attempts`, `interview_records`, `assistant_sessions`, `learning_sessions`, `insights_history`, `documents`) are stored per authenticated user in PostgreSQL.
- **Genuine AI Error Handling**: When `AI_OPENROUTER_API_KEY` is missing or the provider fails, the backend returns HTTP `400`/`502`/`503` with an explicit error rather than fabricating AI responses.

---

## Local Setup

### Prerequisites

- **Node.js 20+** and **npm**
- **Python 3.10+**
- **PostgreSQL 15+ with `pgvector`** (or Docker Desktop)
- **OpenRouter API Key** (for AI chat, tutor, notes, flashcards, quiz, interview, roadmaps, Digital Twin, and RAG embeddings)

### 1. Environment Variables

Copy `.env.example` to `backend/.env` (and optionally `.env.local` at the repository root) and fill in your real values:

```env
# backend/.env
DATABASE_URL=postgresql+asyncpg://ai_user:ai_password@localhost:5432/ai_time_machine
SECRET_KEY=replace-with-a-random-secret-of-at-least-32-characters
FRONTEND_ORIGIN=http://localhost:3000
AI_OPENROUTER_API_KEY=your-openrouter-api-key
OPENROUTER_MODEL=openai/gpt-4o-mini
EMBEDDING_MODEL=openai/text-embedding-3-small
```

For the root Next.js app (`.env.local`, optional):
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

### 2. Database & Backend Setup

Start PostgreSQL (`pgvector/pgvector:pg15` via Docker or local Postgres):
```bash
docker-compose up -d db
```

Install Python dependencies, apply Alembic migrations, and start FastAPI:
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Verify backend health at `http://localhost:8000/health` and API docs at `http://localhost:8000/docs`.

### 3. Frontend Setup

From the repository root:
```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### 4. Full Docker Compose Option

```bash
docker-compose up --build
```

---

## Testing Instructions

### Frontend Checks
```bash
npx tsc --noEmit
npm run lint
npx next build --webpack
```

### Backend Tests
```bash
cd backend
# Offline API, security, memory manager, and dataset-predictor tests:
pytest tests/api tests/security tests/ai/test_ai_engine.py -k "not llm_factory and not multi_agent_coordinator"

# Live OpenRouter integration tests (requires AI_OPENROUTER_API_KEY + network):
pytest tests/ai/test_ai_engine.py -k "llm_factory or multi_agent_coordinator"

# Live PostgreSQL + pgvector service tests (requires running pgvector DB):
pytest tests/services/
```

---

## Android APK Installation & Backend URL Configuration

The Android project in `android/` packages the complete static Next.js export (`out/`) using Capacitor (`com.aiptm.mobile`).

### Build / Rebuild the APKs Locally

Requires Java 21 (e.g., Android Studio JBR) and Android SDK:
```powershell
npx next build --webpack
npx cap sync android
cd android
$env:JAVA_HOME="C:\Program Files\Android\Android Studio\jbr"
$env:ANDROID_HOME="$env:LOCALAPPDATA\Android\Sdk"
.\gradlew.bat assembleDebug assembleRelease --no-daemon
```
Outputs:
- Debug APK: `android/app/build/outputs/apk/debug/app-debug.apk`
- Signed Release APK: `android/app/build/outputs/apk/release/app-release.apk`

> **Signing note:** Keep your release keystore (`android/app/aiptm-release.jks`) and `android/keystore.properties` private. Both are excluded by `.gitignore`.

### Install on Android Phone
1. Transfer `android/app/build/outputs/apk/release/app-release.apk` to your phone (or install over USB via `adb install -r android/app/build/outputs/apk/release/app-release.apk`).
2. Allow **Install unknown apps** for your file manager when prompted and tap **Install**.

### Configure the Backend URL In-App
- **Android Emulator**: Defaults automatically to `http://10.0.2.2:8000`.
- **Physical Phone (Local Wi-Fi)**:
  1. Start FastAPI with `--host 0.0.0.0 --port 8000` and allow TCP port `8000` in your firewall.
  2. In the Android app, tap **Backend Server: ... (Change)** on the Login/Register page (or open **Settings → Backend Server URL**), enter `http://<YOUR-PC-LAN-IP>:8000`, tap **Save URL**, and tap **Test Connection**.
- **Production Backend**: Enter your deployed `https://...` API URL in **Backend Server URL** and tap **Save URL**.

---

## Production Deployment

See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for complete step-by-step instructions to deploy PostgreSQL (`pgvector`), FastAPI on Render, and Next.js on Vercel.
