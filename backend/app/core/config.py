from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    APP_NAME: str = "JanMitra Civic Complaint API"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"

    DATABASE_URL: str = (
        "postgresql+psycopg2://janmitra:janmitra_dev_pass@database:5432/janmitra"
    )

    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.8-flash"
    AI_TIMEOUT_SECONDS: float = 15.0

    ADMIN_NAME: str = "Municipal Prototype Admin"
    ADMIN_EMAIL: str = "admin@janmitra.local"
    ADMIN_PASSWORD: str = "JanMitra@Admin2026"

    JWT_SECRET: str = "change-this-dev-jwt-secret-in-production"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 480

    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173,http://127.0.0.1:3000"
    SEED_DEMO_DATA: bool = True

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @property
    def has_gemini_key(self) -> bool:
        key = (self.GEMINI_API_KEY or "").strip()
        if not key:
            return False
        placeholders = {
            "your_gemini_api_key_here",
            "your-gemini-api-key",
            "changeme",
            "none",
        }
        return key.lower() not in placeholders


@lru_cache
def get_settings() -> Settings:
    return Settings()
