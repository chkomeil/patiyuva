from pathlib import Path
from typing import Literal

from pydantic import PositiveInt, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env", extra="ignore", hide_input_in_errors=True
    )
    database_url: str
    secret_key: str
    environment: Literal["production", "development", "test"] = "development"
    cors_origins: str = "http://localhost:5173"
    upload_dir: Path = Path("uploads")
    access_token_expire_minutes: PositiveInt = 480
    max_upload_mb: PositiveInt = 5
    public_base_url: str = ""
    seed_user_password: str = ""
    demo_sms: bool = True
    port: int = 8000

    @model_validator(mode="after")
    def check(self):
        if self.database_url.startswith(("postgres://", "postgresql://")):
            self.database_url = (
                "postgresql+psycopg://" + self.database_url.split("://", 1)[1]
            )
        if (
            not self.secret_key
            or self.environment == "production"
            and (len(self.secret_key) < 32 or self.secret_key.startswith("change-me"))
        ):
            raise ValueError("Geçersiz imza anahtarı.")
        return self


settings = Settings()

