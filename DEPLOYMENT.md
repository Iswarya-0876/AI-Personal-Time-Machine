# Production Deployment Guide

This guide describes how to deploy **AI Personal Time Machine** from GitHub (`https://github.com/Iswarya-0876/AI-Personal-Time-Machine`).

## Architecture Overview

1. **Database**: PostgreSQL 15+ with the `pgvector` extension enabled (e.g., Render PostgreSQL, Neon, Supabase, or Railway Postgres).
2. **Backend API**: FastAPI (`backend/`) deployed on **Render** (via `render.yaml` or a Python Web Service).
3. **Web Frontend**: Root Next.js static export (`out/`) deployed on **Vercel** (via `vercel.json`).
4. **Android App**: Capacitor release APK (`com.aiptm.mobile`) pointed to the deployed HTTPS backend URL in-app or via `NEXT_PUBLIC_API_URL` at build time.

> **Why not Streamlit Community Cloud?** Streamlit Cloud only runs Python Streamlit scripts (`st.*`). It cannot run a Next.js App Router frontend alongside a separate async FastAPI + pgvector backend. Keep the Vercel (Next.js) + Render (FastAPI + PostgreSQL/pgvector) architecture.

---

## Step 1: Provision PostgreSQL with `pgvector`

Ensure your managed PostgreSQL provider supports the `vector` extension (`pgvector`):

- **Option A — Neon / Supabase / Railway pgvector**: Create a PostgreSQL 15+ database and confirm `pgvector` is available (`CREATE EXTENSION IF NOT EXISTS vector;` is executed automatically by Alembic revision `ff4e480a820d`).
- **Option B — Render PostgreSQL**: Provision a PostgreSQL instance via `render.yaml` (note: confirm `pgvector` extension support on your chosen plan, or point `DATABASE_URL` to a `pgvector`-enabled PostgreSQL database such as Neon/Supabase).

Copy the database connection string. `backend/app/core/config.py` automatically converts `postgres://` or `postgresql://` prefixes to `postgresql+asyncpg://`.

---

## Step 2: Deploy FastAPI Backend on Render

1. Sign in to [Render](https://render.com) and choose **New → Blueprint** (to use [`render.yaml`](./render.yaml)) or **New → Web Service** connected to `Iswarya-0876/AI-Personal-Time-Machine`.
2. Configure the Web Service settings:
   - **Root Directory**: `backend`
   - **Runtime**: Python 3
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path**: `/health`
3. Set the required Environment Variables in Render:
   - `DATABASE_URL`: Your PostgreSQL connection string (`postgresql+asyncpg://...` or `postgresql://...`).
   - `SECRET_KEY`: Random 32+ character secret string.
   - `AI_OPENROUTER_API_KEY`: Your OpenRouter API key.
   - `OPENROUTER_MODEL`: `openai/gpt-4o-mini` (or your preferred OpenRouter chat model).
   - `EMBEDDING_MODEL`: `openai/text-embedding-3-small`
   - `FRONTEND_ORIGIN`: Your production Vercel URL (e.g., `https://your-app.vercel.app`).
   - `BACKEND_CORS_ORIGINS`: Comma-separated list of any extra allowed origins (optional).
   - `CORS_ORIGIN_REGEX`: `https://.*\.vercel\.app` (allows Vercel preview URLs).
   - `DEBUG`: `false`
4. Deploy the service and verify `https://<your-backend>.onrender.com/health` returns `{"status": "healthy", ...}`.

> **Note on Redis:** Redis is optional in the current implementation. Only set `REDIS_URL` if you later enable Redis caching/workers.

---

## Step 3: Deploy Next.js Frontend on Vercel

1. Sign in to [Vercel](https://vercel.com) and click **Add New → Project**.
2. Import `Iswarya-0876/AI-Personal-Time-Machine` with **Root Directory** left at `.` (the repository root — do **not** select `frontend/`).
3. Vercel detects [`vercel.json`](./vercel.json):
   - **Build Command**: `npx next build --webpack`
   - **Output Directory**: `out`
4. Add Environment Variable in Vercel:
   - `NEXT_PUBLIC_API_URL`: `https://<your-backend>.onrender.com` (no trailing slash).
5. Deploy and verify your live site at `https://<your-app>.vercel.app`.
6. Copy your final Vercel URL back into Render's `FRONTEND_ORIGIN` environment variable if it differs from the initial value.

---

## Step 4: Connect the Android APK to Production

You do not need to rebuild the APK just to change the backend URL:
1. Install `android/app/build/outputs/apk/release/app-release.apk` on your Android phone.
2. On the **Login** screen, tap **Backend Server: ... (Change)** (or open **Settings → Backend Server URL**).
3. Enter `https://<your-backend>.onrender.com`, tap **Save URL**, and tap **Test Connection**.

If you want `https://<your-backend>.onrender.com` baked in as the default for new installs:
```powershell
$env:NEXT_PUBLIC_API_URL="https://<your-backend>.onrender.com"
npx next build --webpack
npx cap sync android
```
Then re-run `.\gradlew.bat assembleRelease` inside `android/`.

---

## Security Checklist Before Going Live

- Rotate any development API keys or passwords that were only used locally.
- Set a strong random `SECRET_KEY` on Render.
- Keep `DEBUG=false` in production.
- Ensure `backend/.env`, `.env`, `.env.local`, `android/keystore.properties`, and `android/app/aiptm-release.jks` remain untracked (`.gitignore` already excludes them).
- Confirm HTTPS is enabled for both Vercel and Render URLs.
