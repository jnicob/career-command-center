from __future__ import annotations

from pathlib import Path

import pytest

from career_command_center.infrastructure.config import load_settings


def test_load_settings_defaults_to_sample_data_dir(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.delenv("CAREER_DATA_DIR", raising=False)
    monkeypatch.delenv("API_HOST", raising=False)
    monkeypatch.delenv("API_PORT", raising=False)

    settings = load_settings(repo_root=tmp_path)
    assert settings.career_data_dir == (tmp_path / "data" / "sample").resolve()
    assert settings.api_host == "127.0.0.1"
    assert settings.api_port == 8000


def test_load_settings_reads_dotenv_and_env_overrides_dotenv(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    (tmp_path / ".env").write_text(
        'CAREER_DATA_DIR="./custom-data"\nAPI_PORT=8100\n',
        encoding="utf-8",
    )
    monkeypatch.delenv("CAREER_DATA_DIR", raising=False)
    monkeypatch.delenv("API_PORT", raising=False)

    from_dotenv = load_settings(repo_root=tmp_path)
    assert from_dotenv.career_data_dir == (tmp_path / "custom-data").resolve()
    assert from_dotenv.api_port == 8100

    monkeypatch.setenv("API_PORT", "9000")
    overridden = load_settings(repo_root=tmp_path)
    assert overridden.api_port == 9000
