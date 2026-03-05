import os
import subprocess
import sys
import time
from collections import defaultdict
from typing import Optional

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger
from pydantic import BaseModel, Field, field_validator

load_dotenv(override=True)

DAILY_API_KEY = os.getenv("DAILY_API_KEY", "")
DAILY_API_URL = "https://api.daily.co/v1"

app = FastAPI(title="Agent Console API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://frontend:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Rate limiting (simple in-memory, per-IP)
# ---------------------------------------------------------------------------
_rate_limit_store: dict[str, list[float]] = defaultdict(list)
RATE_LIMIT_MAX = 5
RATE_LIMIT_WINDOW = 60  # seconds


def _check_rate_limit(client_ip: str) -> None:
    now = time.time()
    timestamps = _rate_limit_store[client_ip]
    _rate_limit_store[client_ip] = [t for t in timestamps if now - t < RATE_LIMIT_WINDOW]
    if len(_rate_limit_store[client_ip]) >= RATE_LIMIT_MAX:
        raise HTTPException(
            status_code=429,
            detail=f"Rate limit exceeded. Max {RATE_LIMIT_MAX} sessions per {RATE_LIMIT_WINDOW}s.",
        )
    _rate_limit_store[client_ip].append(now)


# ---------------------------------------------------------------------------
# Config schema (validated with Pydantic)
# ---------------------------------------------------------------------------
class BotConfig(BaseModel):
    system_prompt: str = Field(
        default="You are a helpful voice assistant. Keep your responses concise.",
        min_length=1,
        max_length=4000,
    )
    llm_temperature: float = Field(default=0.7, ge=0.0, le=2.0)
    max_tokens: int = Field(default=150, ge=1, le=4096)
    stt_temperature: float = Field(default=0.0, ge=0.0, le=1.0)
    tts_voice: str = Field(default="79a125e8-cd45-4c13-8a67-188112f4dd22")
    tts_speed: float = Field(default=1.0, ge=0.5, le=2.0)
    tts_temperature: float = Field(default=0.5, ge=0.0, le=1.0)
    interruptibility: float = Field(default=0.5, ge=0.0, le=1.0)

    @field_validator("system_prompt")
    @classmethod
    def sanitize_prompt(cls, v: str) -> str:
        return v.strip()


# ---------------------------------------------------------------------------
# Daily helpers (with retries)
# ---------------------------------------------------------------------------
MAX_RETRIES = 3


async def _daily_request(method: str, path: str, json: Optional[dict] = None) -> dict:
    """Make a request to the Daily REST API with retries."""
    url = f"{DAILY_API_URL}{path}"
    headers = {"Authorization": f"Bearer {DAILY_API_KEY}"}

    for attempt in range(1, MAX_RETRIES + 1):
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                resp = await client.request(method, url, headers=headers, json=json)
                resp.raise_for_status()
                return resp.json()
        except httpx.HTTPStatusError as exc:
            logger.error(f"Daily API error (attempt {attempt}): {exc.response.status_code}")
            if attempt == MAX_RETRIES:
                raise HTTPException(502, f"Daily API error: {exc.response.status_code}")
        except httpx.RequestError as exc:
            logger.error(f"Daily API connection error (attempt {attempt}): {exc}")
            if attempt == MAX_RETRIES:
                raise HTTPException(502, "Could not connect to Daily API")


async def create_daily_room() -> dict:
    room = await _daily_request(
        "POST",
        "/rooms",
        json={
            "properties": {
                "exp": int(time.time()) + 3600,
                "enable_chat": False,
            }
        },
    )
    logger.info(f"Created Daily room: {room.get('url')}")
    return room


async def create_daily_token(room_name: str, is_owner: bool = False) -> str:
    data = await _daily_request(
        "POST",
        "/meeting-tokens",
        json={
            "properties": {
                "room_name": room_name,
                "is_owner": is_owner,
                "exp": int(time.time()) + 3600,
            }
        },
    )
    return data["token"]


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------
@app.get("/health")
async def health():
    return {"status": "ok"}


@app.post("/start")
async def start_bot(config: BotConfig, request: Request):
    client_ip = request.client.host if request.client else "unknown"
    _check_rate_limit(client_ip)

    if not DAILY_API_KEY:
        raise HTTPException(500, "DAILY_API_KEY is not configured")

    room = await create_daily_room()
    room_url = room["url"]
    room_name = room["name"]

    bot_token = await create_daily_token(room_name, is_owner=True)
    user_token = await create_daily_token(room_name)

    bot_cmd = [
        sys.executable,
        os.path.join(os.path.dirname(__file__), "bot.py"),
        "--room-url", room_url,
        "--token", bot_token,
        "--config", config.model_dump_json(),
    ]

    logger.info(f"Spawning bot for room {room_name}")
    subprocess.Popen(bot_cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)

    return {
        "room_url": room_url,
        "token": user_token,
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("server:app", host="0.0.0.0", port=8000, reload=True)
