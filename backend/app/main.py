from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.routes import auth, hearing, safety, sign, vision
from app.schemas.common import HealthResponse
from app.utils.logger import get_logger

settings = get_settings()
logger = get_logger("accessone.api")

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "Modular FastAPI backend for AccessOne AI — Intelligent Multimodal Assistive System "
        "(Vision AI, Hearing Assist, Sign Bridge, Safety Assist)."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
)

origins = settings.cors_origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=origins != ["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_private_network_header(request: Request, call_next):
    response = await call_next(request)
    if request.headers.get("access-control-request-private-network") == "true":
        response.headers["Access-Control-Allow-Private-Network"] = "true"
    return response


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.error("Unhandled error on %s %s: %s", request.method, request.url.path, type(exc).__name__)
    return JSONResponse(
        status_code=500,
        content={"detail": "An internal server error occurred. Please try again."},
    )


@app.get("/health", response_model=HealthResponse, tags=["System"])
@app.get("/api/v1/health", response_model=HealthResponse, tags=["System"])
def health_check() -> HealthResponse:
    return HealthResponse(
        status="ok",
        service=settings.app_name,
        version=settings.app_version,
        environment=settings.environment,
    )


API_V1_PREFIX = "/api/v1"
app.include_router(auth.router, prefix=API_V1_PREFIX)
app.include_router(vision.router, prefix=API_V1_PREFIX)
app.include_router(hearing.router, prefix=API_V1_PREFIX)
app.include_router(sign.router, prefix=API_V1_PREFIX)
app.include_router(safety.router, prefix=API_V1_PREFIX)
