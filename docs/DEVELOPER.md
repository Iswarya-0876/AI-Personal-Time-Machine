# Developer Onboarding & Testing Manual

## Setup Environment
1. Install Python 3.11+, Node.js 20+, and Flutter 3+.
2. Configure `.env` file with backend settings.

## Running Tests
```bash
# Backend Pytest Suite
cd backend
pytest backend/tests/ai/test_ai_engine.py

# Frontend ESLint & Build Check
cd frontend
npm run lint
npm run build
```
