"""
config.py - Centralised configuration for Safe Route AI.

Values are loaded from environment variables (or .env via python-dotenv).
"""

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # ── Google Maps ─────────────────────────────────────────────────────
    GOOGLE_MAPS_API_KEY: str = "YOUR_API_KEY_HERE"

    # ── Risk-score weights (must sum to 1.0) ────────────────────────────
    WEIGHT_INCIDENT: float = 0.40   # active incidents along route
    WEIGHT_TIME:     float = 0.25   # time-of-day risk factor
    WEIGHT_SEGMENT:  float = 0.15   # historical segment base risk
    WEIGHT_AMENITY:  float = 0.20   # nearby police/hospital/24h-store (inverted)

    # ── API server ──────────────────────────────────────────────────────
    API_HOST: str = "0.0.0.0"
    API_PORT: int = 8000
    DEBUG: bool = False

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
