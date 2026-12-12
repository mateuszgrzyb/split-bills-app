from typing import Literal

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str
    jwt_secret: str
    jwt_algorithm: str = "HS256"
    access_ttl_min: int = 15
    refresh_ttl_days: int = 7
    cookie_secure: bool = False  # True behind HTTPS
    # "none" when the frontend is on another site than the API (GitHub Pages ->
    # Vercel); otherwise browsers won't send the refresh cookie cross-site
    cookie_samesite: Literal["lax", "strict", "none"] = "lax"
    cors_origins: list[str] = ["*"]

    @model_validator(mode="after")
    def samesite_none_needs_secure(self) -> "Settings":
        # browsers silently drop SameSite=None cookies that aren't Secure
        if self.cookie_samesite == "none" and not self.cookie_secure:
            raise ValueError("COOKIE_SAMESITE=none requires COOKIE_SECURE=true")
        return self


SETTINGS = Settings()
