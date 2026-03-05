# Agent Console - Interruptible Voice AI

A full-stack Voice AI interface where you talk to a configurable assistant with real-time state indicators and latency metrics.

## Architecture

```
Frontend (Next.js)  <-- WebRTC via Daily -->  Backend (Python/Pipecat)
                                                  |
                                             Pipeline:
                                             Transport In (user audio)
                                             -> VAD (Silero)
                                             -> STT (Deepgram)
                                             -> LLM (OpenAI)
                                             -> TTS (Cartesia)
                                             -> Transport Out (bot audio)
```

## Features

- **Config Panel**: Set system prompt, LLM/STT/TTS temperatures, voice, speed, and interruptibility percentage
- **Voice Bot**: Pipecat pipeline with Deepgram + OpenAI + Cartesia
- **Dashboard**: Real-time bot state indicator (Listening / Thinking / Speaking) and round-trip latency display
- **Interruptibility**: Configurable 0-100% — controls how easily the user can interrupt the bot mid-speech
- **Production-ready**: Error boundaries, input validation (Pydantic + Zod), rate limiting, CORS, retries, structured logging

## Prerequisites

You need API keys for four services (all have free tiers):

| Service | Purpose | Sign up |
|---------|---------|---------|
| Daily.co | WebRTC rooms | https://dashboard.daily.co |
| Deepgram | Speech-to-Text | https://deepgram.com |
| OpenAI | LLM | https://platform.openai.com |
| Cartesia | Text-to-Speech | https://cartesia.ai |

## Quick Start (Docker)

1. Copy and fill in your API keys:
   ```bash
   cp .env.example .env
   # Edit .env with your API keys
   ```

2. Start everything:
   ```bash
   docker compose up --build
   ```

3. Open http://localhost:3000

## Local Development

### Backend

```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python server.py
```

The API runs at http://localhost:8000.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The app runs at http://localhost:3000.

## Running Tests

### Backend
```bash
cd backend
python -m pytest tests/ -v
```

### Frontend
```bash
cd frontend
npm test
```

## Project Structure

```
├── backend/
│   ├── server.py           # FastAPI server (/start endpoint)
│   ├── bot.py              # Pipecat voice pipeline
│   ├── config_utils.py     # Config parsing & interruptibility mapping
│   ├── requirements.txt
│   ├── Dockerfile
│   └── tests/
│       ├── test_server.py  # Server + config validation tests
│       └── test_bot.py     # Config utility tests
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx          # Main page
│   │   │   ├── layout.tsx        # Root layout
│   │   │   └── api/start/route.ts # API proxy to backend
│   │   ├── components/
│   │   │   ├── ConfigPanel.tsx   # Bot configuration form
│   │   │   ├── Dashboard.tsx     # Bot state + latency display
│   │   │   ├── VoiceSession.tsx  # WebRTC session manager
│   │   │   └── ErrorBoundary.tsx # React error boundary
│   │   ├── hooks/
│   │   │   ├── useBotState.ts    # Bot state tracking hook
│   │   │   └── useLatency.ts     # Latency tracking hook
│   │   ├── lib/
│   │   │   ├── types.ts          # Shared TypeScript types
│   │   │   └── validation.ts     # Zod input validation
│   │   └── __tests__/            # Component tests
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
├── .env.example
└── README.md
```

## How Interruptibility Works

The interruptibility percentage (0-100%) controls how easily a user can interrupt the bot:

- **0%**: Bot cannot be interrupted — it finishes speaking before processing new input
- **50%**: Bot can be interrupted after the user speaks 2-3 words
- **100%**: Bot is immediately interrupted when the user starts speaking

This maps to Pipecat's `allow_interruptions` flag and `min_words` parameter internally.
