import structlog
from fastapi import FastAPI, Response
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api.v1.api import api_router
from app.core.security_middleware import OWASPSecurityMiddleware
from app.core.monitoring import PrometheusMetricsMiddleware, get_prometheus_metrics

logger = structlog.get_logger()

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json"
)

# Add OWASP Security & Prometheus Monitoring Middleware
app.add_middleware(OWASPSecurityMiddleware)
app.add_middleware(PrometheusMetricsMiddleware)

# Set all CORS enabled origins
if settings.BACKEND_CORS_ORIGINS:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[str(origin).strip("/") for origin in settings.BACKEND_CORS_ORIGINS],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

app.include_router(api_router, prefix=settings.API_V1_STR)

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": settings.PROJECT_NAME, "version": "2.4.0"}

@app.get("/metrics")
async def metrics():
    return Response(content=get_prometheus_metrics(), media_type="text/plain")
