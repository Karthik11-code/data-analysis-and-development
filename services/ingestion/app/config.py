from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration, read from environment variables (or a local .env file)."""

    database_url: str = "postgresql+asyncpg://telemetry:telemetry@localhost:5432/telemetry"
    api_key: str  # required: the service refuses to start without it

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


@lru_cache
def get_settings() -> Settings:
    return Settings()
