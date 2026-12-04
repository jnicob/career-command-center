from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from career_command_center.domain.opportunity import DEFAULT_STALE_DAYS


def _find_repo_root() -> Path:
    # backend/src/career_command_center/infrastructure/config.py -> repo root is 4 parents up
    return Path(__file__).resolve().parents[4]


def _parse_env_file(env_path: Path) -> dict[str, str]:
    values: dict[str, str] = {}
    if not env_path.is_file():
        return values
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in {"'", '"'}:
            value = value[1:-1]
        values[key] = value
    return values


@dataclass(frozen=True, slots=True)
class Settings:
    career_data_dir: Path
    api_host: str = "127.0.0.1"
    api_port: int = 8000
    stale_after_days: int = DEFAULT_STALE_DAYS


def load_settings(*, repo_root: Path | None = None) -> Settings:
    root = repo_root or _find_repo_root()
    dotenv_values = _parse_env_file(root / ".env")

    def get_var(name: str, default: str) -> str:
        if name in os.environ and os.environ[name].strip() != "":
            return os.environ[name].strip()
        if name in dotenv_values and dotenv_values[name].strip() != "":
            return dotenv_values[name].strip()
        return default

    raw_data_dir = get_var("CAREER_DATA_DIR", "./data/sample")
    data_dir = Path(raw_data_dir).expanduser()
    if not data_dir.is_absolute():
        data_dir = (root / data_dir).resolve()

    api_host = get_var("API_HOST", "127.0.0.1")
    api_port = int(get_var("API_PORT", "8000"))
    stale_after_days = int(get_var("STALE_AFTER_DAYS", str(DEFAULT_STALE_DAYS)))

    return Settings(
        career_data_dir=data_dir,
        api_host=api_host,
        api_port=api_port,
        stale_after_days=stale_after_days,
    )
