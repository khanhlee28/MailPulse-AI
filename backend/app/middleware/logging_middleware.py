import time
import logging
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

logger = logging.getLogger("mailpulse.access")
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")

class LoggingMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        start_time = time.time()
        
        # Never log Authorization headers or sensitive query parameters
        client_host = request.client.host if request.client else "unknown"
        path = request.url.path
        method = request.method
        
        response = await call_next(request)
        
        process_time = (time.time() - start_time) * 1000
        response.headers["X-Process-Time"] = f"{process_time:.2f}ms"
        
        logger.info(
            f"Client: {client_host} | {method} {path} | Status: {response.status_code} | Duration: {process_time:.2f}ms"
        )
        return response
