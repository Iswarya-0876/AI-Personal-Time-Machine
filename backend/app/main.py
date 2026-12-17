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
cors_origins = {str(origin).rstrip("/") for origin in settings.BACKEND_CORS_ORIGINS}
cors_origins.add(settings.FRONTEND_ORIGIN.rstrip("/"))
cors_origins.add("http://localhost:3000")
cors_origins.add("http://127.0.0.1:3000")
cors_origins.add("https://localhost")
cors_origins.add("http://localhost")
cors_origins.add("capacitor://localhost")
app.add_middleware(
    CORSMiddleware,
    allow_origins=sorted(cors_origins),
    allow_origin_regex=settings.CORS_ORIGIN_REGEX or None,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(api_router, prefix=settings.API_V1_STR)

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": settings.PROJECT_NAME, "version": "2.4.0"}

@app.get("/metrics")
async def metrics():
    return Response(content=get_prometheus_metrics(), media_type="text/plain")
