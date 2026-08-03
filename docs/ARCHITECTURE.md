# Architecture & Design Specification - AI Personal Time Machine

## Architecture Overview
The platform adheres strictly to **Clean Architecture**, **Domain-Driven Design (DDD)**, and **SOLID Principles** organized within a microservices-ready monorepo.

```
                    ┌────────────────────────────────────────┐
                    │ Next.js 15 Web / Flutter Mobile App   │
                    └───────────────────┬────────────────────┘
                                        │ HTTPS / WebSockets
                                        ▼
                    ┌────────────────────────────────────────┐
                    │     NGINX Reverse Proxy & Rate Limiter  │
                    └───────────────────┬────────────────────┘
                                        │
                                        ▼
                    ┌────────────────────────────────────────┐
                    │      FastAPI Microservice Engine       │
                    │ ┌────────────────────────────────────┐ │
                    │ │  Multi-Agent Swarm (LangGraph)     │ │
                    │ ├────────────────────────────────────┤ │
                    │ │  Multi-Tier Memory (Vector + Graph)│ │
                    │ ├────────────────────────────────────┤ │
                    │ │  Future Timeline & Predictors      │ │
                    │ └────────────────────────────────────┘ │
                    └──────┬──────────────┬─────────────┬────┘
                           │              │             │
                           ▼              ▼             ▼
                    ┌──────────┐   ┌────────────┐   ┌─────────┐
                    │PostgreSQL│   │  pgvector  │   │  Redis  │
                    │Database  │   │Vector Store│   │ Cache   │
                    └──────────┘   └────────────┘   └─────────┘
```

## Core Modules
1. **Domain Layer (`app/domain/`)**: Pure business logic models (`User`, `Role`, `AuditLog`).
2. **AI Engine (`app/ai/`)**:
   - `llm/`: Unified provider interface (OpenAI, Gemini, Llama).
   - `memory/`: Short-term, long-term, episodic, semantic, knowledge graph memory.
   - `agents/`: LangGraph Coordinator & 8 domain sub-agents.
   - `simulation/`: Monte Carlo scenario generator and 7 prediction engines.
   - `explainability/`: Explainable AI (XAI) confidence & rationale engine.
