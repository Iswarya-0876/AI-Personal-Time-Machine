import time
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

REQUEST_COUNT = 0
TOTAL_LATENCY_MS = 0.0

class PrometheusMetricsMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next) -> Response:
        global REQUEST_COUNT, TOTAL_LATENCY_MS
        start_time = time.time()
        
        response = await call_next(request)
        
        latency = (time.time() - start_time) * 1000.0
        REQUEST_COUNT += 1
        TOTAL_LATENCY_MS += latency
        
        response.headers["X-Process-Time-MS"] = f"{latency:.2f}"
        return response

def get_prometheus_metrics() -> str:
    global REQUEST_COUNT, TOTAL_LATENCY_MS
    avg_latency = (TOTAL_LATENCY_MS / REQUEST_COUNT) if REQUEST_COUNT > 0 else 0.0
    return (
        "# HELP http_requests_total Total number of HTTP requests\n"
        "# TYPE http_requests_total counter\n"
        f"http_requests_total {REQUEST_COUNT}\n\n"
        "# HELP http_request_latency_ms_average Average latency in MS\n"
        "# TYPE http_request_latency_ms_average gauge\n"
        f"http_request_latency_ms_average {avg_latency:.2f}\n"
    )
