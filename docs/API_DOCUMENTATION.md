# API Reference Documentation - AI Personal Time Machine

Interactive OpenAPI Swagger UI is available at `http://localhost:8000/docs`.

## 1. Authentication Endpoints
- `POST /api/v1/auth/register`: User registration with Argon2 password hashing.
- `POST /api/v1/auth/login`: OAuth2 compatible token login, returning JWT access token.

## 2. Digital Twin & AI Endpoints
- `POST /api/v1/ai/twin/query`: Submit query to Digital Twin via Multi-Agent Swarm.
- `POST /api/v1/ai/memory/add`: Ingest episodic memory into Vector Store.
- `GET /api/v1/ai/memory/search?q={query}`: Vector similarity search across personal memories.
- `POST /api/v1/ai/timeline/generate`: Generate multi-horizon Future Timeline.
- `POST /api/v1/ai/simulation/scenario`: Execute Monte Carlo "What If?" scenario.
- `GET /api/v1/ai/predict/{domain}`: Get XAI domain predictions with confidence scores (Domains: `career`, `academic`, `health`, `finance`, `productivity`, `habit`, `goal`).
- `GET /api/v1/ai/evaluation/metrics`: Retrieve model accuracy and latency metrics.

## 3. User Management Endpoints
- `GET /api/v1/users/me`: Retrieve active profile details.
- `PUT /api/v1/users/me`: Update profile attributes.
- `GET /api/v1/users/`: List all system users (Superuser only).
