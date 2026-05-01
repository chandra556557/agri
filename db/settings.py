"""Typed application settings, sourced from .env or environment variables."""

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        env_prefix="QS_",
        extra="ignore",
    )

    db_host:     str        = Field(default="localhost")
    db_port:     int        = Field(default=5432)
    db_user:     str        = Field(default="postgres")
    db_password: SecretStr  = Field(default=SecretStr("changeme"))
    db_name:     str        = Field(default="quantumshield")

    env:       str = Field(default="development")
    log_level: str = Field(default="info")

    @property
    def database_url(self) -> str:
        """Async SQLAlchemy URL — uses asyncpg driver."""
        pwd = self.db_password.get_secret_value()
        return f"postgresql+asyncpg://{self.db_user}:{pwd}@{self.db_host}:{self.db_port}/{self.db_name}"

    @property
    def database_url_sync(self) -> str:
        """Sync URL — used by Alembic migrations (psycopg)."""
        pwd = self.db_password.get_secret_value()
        return f"postgresql+psycopg://{self.db_user}:{pwd}@{self.db_host}:{self.db_port}/{self.db_name}"


settings = Settings()
