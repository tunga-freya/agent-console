"""Tests for the FastAPI server endpoints and config validation."""

import time
from unittest.mock import AsyncMock, patch

import pytest
from fastapi.testclient import TestClient

from server import BotConfig, app, _check_rate_limit, _rate_limit_store


@pytest.fixture(autouse=True)
def clear_rate_limits():
    _rate_limit_store.clear()
    yield
    _rate_limit_store.clear()


@pytest.fixture
def client():
    return TestClient(app)


# ---------------------------------------------------------------------------
# Config validation
# ---------------------------------------------------------------------------
class TestBotConfig:
    def test_default_config(self):
        config = BotConfig()
        assert config.llm_temperature == 0.7
        assert config.max_tokens == 150
        assert config.interruptibility == 0.5

    def test_valid_config(self):
        config = BotConfig(
            system_prompt="You are a pirate.",
            llm_temperature=1.5,
            max_tokens=300,
            stt_temperature=0.3,
            tts_voice="test-voice-id",
            tts_speed=1.5,
            tts_temperature=0.8,
            interruptibility=0.9,
        )
        assert config.system_prompt == "You are a pirate."
        assert config.llm_temperature == 1.5
        assert config.interruptibility == 0.9

    def test_temperature_out_of_range(self):
        with pytest.raises(Exception):
            BotConfig(llm_temperature=3.0)

    def test_temperature_negative(self):
        with pytest.raises(Exception):
            BotConfig(llm_temperature=-0.1)

    def test_max_tokens_zero(self):
        with pytest.raises(Exception):
            BotConfig(max_tokens=0)

    def test_max_tokens_too_large(self):
        with pytest.raises(Exception):
            BotConfig(max_tokens=5000)

    def test_empty_system_prompt(self):
        with pytest.raises(Exception):
            BotConfig(system_prompt="")

    def test_system_prompt_whitespace_stripped(self):
        config = BotConfig(system_prompt="  Hello world  ")
        assert config.system_prompt == "Hello world"

    def test_interruptibility_bounds(self):
        assert BotConfig(interruptibility=0.0).interruptibility == 0.0
        assert BotConfig(interruptibility=1.0).interruptibility == 1.0
        with pytest.raises(Exception):
            BotConfig(interruptibility=1.5)
        with pytest.raises(Exception):
            BotConfig(interruptibility=-0.1)

    def test_tts_speed_bounds(self):
        assert BotConfig(tts_speed=0.5).tts_speed == 0.5
        assert BotConfig(tts_speed=2.0).tts_speed == 2.0
        with pytest.raises(Exception):
            BotConfig(tts_speed=0.3)
        with pytest.raises(Exception):
            BotConfig(tts_speed=2.5)


# ---------------------------------------------------------------------------
# Rate limiting
# ---------------------------------------------------------------------------
class TestRateLimiting:
    def test_allows_under_limit(self):
        for _ in range(5):
            _check_rate_limit("127.0.0.1")

    def test_blocks_over_limit(self):
        for _ in range(5):
            _check_rate_limit("127.0.0.1")
        from fastapi import HTTPException

        with pytest.raises(HTTPException) as exc_info:
            _check_rate_limit("127.0.0.1")
        assert exc_info.value.status_code == 429

    def test_different_ips_independent(self):
        for _ in range(5):
            _check_rate_limit("10.0.0.1")
        _check_rate_limit("10.0.0.2")


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------
class TestHealthEndpoint:
    def test_health(self, client):
        resp = client.get("/health")
        assert resp.status_code == 200
        assert resp.json() == {"status": "ok"}


class TestStartEndpoint:
    @patch("server.DAILY_API_KEY", "test-key")
    @patch("server.create_daily_room", new_callable=AsyncMock)
    @patch("server.create_daily_token", new_callable=AsyncMock)
    @patch("server.subprocess.Popen")
    def test_start_success(self, mock_popen, mock_token, mock_room, client):
        mock_room.return_value = {"url": "https://test.daily.co/room", "name": "room"}
        mock_token.return_value = "test-token"

        resp = client.post("/start", json={"system_prompt": "Be nice"})
        assert resp.status_code == 200
        data = resp.json()
        assert "room_url" in data
        assert "token" in data
        assert data["room_url"] == "https://test.daily.co/room"
        mock_popen.assert_called_once()

    @patch("server.DAILY_API_KEY", "")
    def test_start_no_api_key(self, client):
        resp = client.post("/start", json={})
        assert resp.status_code == 500

    def test_start_invalid_config(self, client):
        resp = client.post("/start", json={"llm_temperature": 5.0})
        assert resp.status_code == 422
