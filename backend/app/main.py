from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import admin, analytics, complaints, health
from app.core.config import get_settings
from app.db.init_db import init_db

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db(settings)
    yield


app = FastAPI(
    title="JanMitra 2.0",
    version="2.0.0",
    description=(
        "AI-Powered, Multilingual, Voice-First Civic Complaint Platform. "
        "Speak. Report. Resolve."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix="/api")
app.include_router(complaints.router, prefix="/api")
app.include_router(analytics.router, prefix="/api")
app.include_router(admin.router, prefix="/api")


@app.get("/", include_in_schema=False)
def root():
    return {
        "name": "JanMitra 2.0 API",
        "tagline": "Speak. Report. Resolve.",
        "docs": "/docs",
        "health": "/api/health",
    }
