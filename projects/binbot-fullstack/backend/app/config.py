"""Configuration settings for BinBot backend."""
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parent.parent
DEFAULT_DB_PATH = BACKEND_DIR / "binbot.db"


class Settings(BaseSettings):
    binbot_env: str = "development"
    database_url: str = f"sqlite:///{DEFAULT_DB_PATH.as_posix()}"
    backend_host: str = "127.0.0.1"
    backend_port: int = 8000
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    sim_tick_interval_ms: int = 800

    # Case-study immutable safety & performance constants
    case_study_total_robots: int = 120
    case_study_initial_active_robots: int = 3
    case_study_total_pickers: int = 200
    case_study_target_picks_per_hour: float = 900.0
    case_study_robot_speed_mps: float = 1.5
    case_study_separation_mm: float = 400.0

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR.parent / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def idealized_stop_budget_ms(self) -> float:
        """Idealized reaction-travel budget: (0.4 m / 1.5 m/s) * 1000 = 266.67 ms."""
        return round((self.case_study_separation_mm / 1000.0) / self.case_study_robot_speed_mps * 1000.0, 2)

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
