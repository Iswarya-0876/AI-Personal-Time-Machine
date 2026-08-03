# AI Personal Time Machine - Enterprise SaaS Platform

[![CI/CD Pipeline](https://github.com/Iswarya-0876/AI-Personal-Time-Machine/actions/workflows/ci.yml/badge.svg)](https://github.com/Iswarya-0876/AI-Personal-Time-Machine/actions)
![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Python](https://img.shields.io/badge/python-3.11-blue.svg)
![Next.js](https://img.shields.io/badge/next.js-15-black.svg)
![Flutter](https://img.shields.io/badge/flutter-3.x-cyan.svg)

An enterprise-grade SaaS platform that models your personal digital twin, maintains multi-tiered memory systems, and executes Monte Carlo trajectory simulations across 1-month to 5-year horizons using a LangGraph multi-agent swarm.

---

## 🌟 Key Features

- **Personal Digital Twin**: Continuous context modeling across career, health, academic, financial, habit, and productivity domains.
- **Multi-Tier Memory Architecture**:
  - **Short-Term Memory**: Redis-backed sliding context window.
  - **Long-Term & Episodic Memory**: Vector Store (pgvector / embeddings) records of past experiences.
  - **Semantic Memory**: Core preference and identity store.
  - **Knowledge Graph**: Node (`KnowledgeNode`) and Edge (`KnowledgeEdge`) graph representations.
- **Multi-Agent Swarm (LangGraph)**: 8 specialized sub-agents (`CareerAgent`, `HealthAgent`, `FinanceAgent`, `AcademicAgent`, `GoalPlanner`, `ProductivityCoach`, `MemoryAgent`, `ResearchAgent`) orchestrated by a central `CoordinatorAgent`.
- **Future Timeline & Scenario Generator**: Branching "What If?" Monte Carlo simulations across 1M, 6M, 1Y, and 5Y horizons.
- **Explainable AI (XAI)**: All predictions feature normalized confidence scores (0.0 to 1.0), step-by-step reasoning traces, feature attributions, and counterfactual scenario analysis.
- **Web App & Mobile App**: Next.js 15 App Router web application with Framer Motion animations, and cross-platform Flutter mobile application.
- **Multi-Cloud Ready**: Deployment manifests for AWS, Render, Railway, Google Cloud Run, Azure, and Kubernetes HPA.

---

## 🛠 Technology Stack

### Frontend & Mobile
- **Web App**: React, Next.js 15 (App Router), TypeScript, Tailwind CSS, Framer Motion, Lucide Icons, Recharts.
- **Mobile**: Flutter, Dark Theme Palette, Offline SQLite Cache, Voice Assistant.

### Backend & AI Engine
- **Framework**: Python 3.11, FastAPI, Pydantic, SQLAlchemy asyncpg, Alembic.
- **Database & Caching**: PostgreSQL 15, pgvector, Redis 7.
- **AI & Agents**: Unified LLM Abstraction (OpenAI, Gemini, Llama/Ollama), RAG Pipeline, LangGraph Pattern, Prompt Manager.

### Security & DevOps
- **Security**: Argon2 Password Hashing, JWT Tokens, RBAC, OWASP Security Headers Middleware, Audit Logging.
- **Cloud & Orchestration**: Docker, NGINX Reverse Proxy & Rate Limiter, Kubernetes HPA, Blue-Green Deployment, GitHub Actions CI/CD.
- **Monitoring**: Prometheus `/metrics` exporter, Structlog CloudWatch-compatible JSON logging.

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- Docker & Docker Compose
- Python 3.11+
- Node.js 20+

### 2. Local Setup
```bash
# Clone the repository
git clone https://github.com/Iswarya-0876/AI-Personal-Time-Machine.git
cd AI-Personal-Time-Machine

# Start PostgreSQL and Redis containers
docker-compose up -d

# Backend setup
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000

# Frontend setup (in a new terminal)
cd ../frontend
npm install
npm run dev
```
Access the application at `http://localhost:3000` and Swagger API docs at `http://localhost:8000/docs`.

---

## 📁 Repository Directory Structure

```
AI-Personal-Time-Machine/
├── backend/                  # FastAPI Application & AI Engine
│   ├── app/
│   │   ├── ai/               # AI Engine (LLM, Memory, Agents, Simulation, XAI)
│   │   ├── api/              # REST API Controllers & Router
│   │   ├── core/             # Security, Redis Cache, Tasks, Monitoring
│   │   ├── db/               # Database Models & Alembic Migrations
│   │   └── domain/           # DDD Entities
│   └── tests/                # Pytest Test Suite
├── frontend/                 # Next.js 15 Web Application
├── mobile/                   # Flutter Mobile Application
├── infrastructure/           # NGINX, Kubernetes HPA, Blue-Green manifests
├── docs/                     # 7 Enterprise Documentation Manuals
└── .github/                  # CI/CD Workflows
```

---

## 📜 Documentation Suite

Comprehensive manuals available under the [`docs/`](./docs/) directory:
- [Deployment Guide](./docs/DEPLOYMENT.md)
- [Architecture Specification](./docs/ARCHITECTURE.md)
- [API Reference Documentation](./docs/API_DOCUMENTATION.md)
- [Developer Onboarding & Testing](./docs/DEVELOPER.md)
- [End-User Manual](./docs/USER_MANUAL.md)
- [Administrator Manual](./docs/ADMIN_MANUAL.md)
- [Project Summary Report](./docs/PROJECT_REPORT.md)

---

## 📄 License
Distributed under the MIT License. See `LICENSE` for details.

## 👤 Author & Contributor
**Iswarya** - [GitHub Profile](https://github.com/Iswarya-0876)
