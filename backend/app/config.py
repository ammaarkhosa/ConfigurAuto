from pydantic import SecretStr
from typing import Literal
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str = (
        "sqlite:///./configurauto.db"
    )

    cors_origins: str = (
        "http://localhost:5173,http://127.0.0.1:5173"
    )

    environment: str = "development"

    ai_provider: Literal["sample", "openai"] = "sample"
    ai_api_key: SecretStr | None = None
    ai_model: str = "gpt-4o-mini"

    serpapi_key: str | None = None

    media_cache_days: int = 30

    media_search_timeout_seconds: int = 15

    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [
            origin.strip()
            for origin in self.cors_origins.split(",")
            if origin.strip()
        ]


settings = Settings()