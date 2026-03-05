"""Pipecat Voice Bot

Configurable voice pipeline: Deepgram STT -> OpenAI LLM -> Cartesia TTS
with interruptibility control, latency tracking, and bot state events.

Spawned by server.py with --room-url, --token, and --config arguments.
"""

import argparse
import asyncio
import json
import os

from dotenv import load_dotenv
from loguru import logger

from config_utils import map_interruptibility, parse_config
from pipecat.audio.vad.silero import SileroVADAnalyzer
from pipecat.frames.frames import (
    BotStartedSpeakingFrame,
    BotStoppedSpeakingFrame,
    Frame,
    LLMRunFrame,
)
from pipecat.observers.user_bot_latency_observer import UserBotLatencyObserver
from pipecat.pipeline.pipeline import Pipeline
from pipecat.pipeline.runner import PipelineRunner
from pipecat.pipeline.task import PipelineParams, PipelineTask
from pipecat.processors.aggregators.llm_context import LLMContext
from pipecat.processors.aggregators.llm_response_universal import (
    LLMContextAggregatorPair,
    LLMUserAggregatorParams,
)
from pipecat.processors.frame_processor import FrameDirection, FrameProcessor
from pipecat.services.cartesia.tts import CartesiaTTSService
from pipecat.services.deepgram.stt import DeepgramSTTService
from pipecat.services.openai.llm import OpenAILLMService
from pipecat.transports.daily.transport import DailyParams, DailyTransport

load_dotenv(override=True)


class BotStateTracker(FrameProcessor):
    """Tracks bot state transitions and sends them to the client via transport messages.

    States: listening, thinking, speaking
    """

    def __init__(self, transport: DailyTransport):
        super().__init__()
        self._transport = transport
        self._state = "listening"

    async def _send_state(self, state: str):
        if state != self._state:
            self._state = state
            logger.info(f"Bot state -> {state}")
            try:
                await self._transport.send_app_message(
                    {"type": "bot-state", "state": state}
                )
            except Exception as e:
                logger.warning(f"Could not send state message: {e}")

    async def process_frame(self, frame: Frame, direction: FrameDirection):
        await super().process_frame(frame, direction)

        if isinstance(frame, BotStartedSpeakingFrame):
            await self._send_state("speaking")
        elif isinstance(frame, BotStoppedSpeakingFrame):
            await self._send_state("listening")

        await self.push_frame(frame, direction)


async def run_bot(room_url: str, token: str, config: dict):
    logger.info(f"Starting bot in room {room_url}")
    logger.info(f"Config: {json.dumps(config, indent=2)}")

    system_prompt = config.get(
        "system_prompt",
        "You are a helpful voice assistant. Keep your responses concise.",
    )
    llm_temperature = config.get("llm_temperature", 0.7)
    max_tokens = config.get("max_tokens", 150)
    tts_voice = config.get("tts_voice", "79a125e8-cd45-4c13-8a67-188112f4dd22")
    tts_speed_val = config.get("tts_speed", 1.0)
    interruptibility = config.get("interruptibility", 0.5)

    allow_interruptions, min_words = map_interruptibility(interruptibility)
    logger.info(
        f"Interruptibility: {interruptibility*100}% -> "
        f"allow={allow_interruptions}, min_words={min_words}"
    )

    # -- Transport --
    transport = DailyTransport(
        room_url,
        token,
        "Voice Bot",
        params=DailyParams(
            audio_in_enabled=True,
            audio_out_enabled=True,
            vad_enabled=True,
            vad_analyzer=SileroVADAnalyzer(),
        ),
    )

    # -- STT (Deepgram) --
    stt = DeepgramSTTService(api_key=os.getenv("DEEPGRAM_API_KEY", ""))

    # -- LLM (OpenAI) --
    llm = OpenAILLMService(
        api_key=os.getenv("OPENAI_API_KEY", ""),
        model="gpt-4o-mini",
        params=OpenAILLMService.InputParams(
            temperature=llm_temperature,
            max_completion_tokens=max_tokens,
        ),
    )

    # -- TTS (Cartesia) --
    tts_speed = "normal"
    if tts_speed_val < 0.8:
        tts_speed = "slow"
    elif tts_speed_val > 1.2:
        tts_speed = "fast"

    tts = CartesiaTTSService(
        api_key=os.getenv("CARTESIA_API_KEY", ""),
        voice_id=tts_voice,
        params=CartesiaTTSService.InputParams(speed=tts_speed),
    )

    # -- Context & Aggregators --
    messages = [{"role": "system", "content": system_prompt}]
    context = LLMContext(messages)
    user_aggregator, assistant_aggregator = LLMContextAggregatorPair(
        context,
        user_params=LLMUserAggregatorParams(
            vad_analyzer=SileroVADAnalyzer(),
        ),
    )

    # -- Bot state tracker --
    state_tracker = BotStateTracker(transport)

    # -- Latency observer --
    latency_observer = UserBotLatencyObserver()

    @latency_observer.event_handler("on_latency_measured")
    async def on_latency_measured(observer, latency):
        logger.info(f"Round-trip latency: {latency:.3f}s")
        try:
            await transport.send_app_message(
                {"type": "latency", "value": round(latency, 3)}
            )
        except Exception as e:
            logger.warning(f"Could not send latency message: {e}")

    # -- Pipeline --
    pipeline = Pipeline(
        [
            transport.input(),
            stt,
            user_aggregator,
            llm,
            tts,
            state_tracker,
            transport.output(),
            assistant_aggregator,
        ]
    )

    task = PipelineTask(
        pipeline,
        params=PipelineParams(
            allow_interruptions=allow_interruptions,
            enable_metrics=True,
            enable_usage_metrics=True,
            observers=[latency_observer],
        ),
    )

    @transport.event_handler("on_first_participant_joined")
    async def on_first_participant_joined(transport, participant):
        logger.info(f"Participant joined: {participant.get('id', 'unknown')}")
        await task.queue_frames([LLMRunFrame()])

    @transport.event_handler("on_participant_left")
    async def on_participant_left(transport, participant, reason):
        logger.info(f"Participant left: {reason}")
        await task.cancel()

    @transport.event_handler("on_client_disconnected")
    async def on_client_disconnected(transport, client):
        logger.info("Client disconnected")
        await task.cancel()

    runner = PipelineRunner(handle_sigint=True)
    await runner.run(task)
    logger.info("Bot finished")


def main():
    parser = argparse.ArgumentParser(description="Pipecat Voice Bot")
    parser.add_argument("--room-url", required=True, help="Daily room URL")
    parser.add_argument("--token", required=True, help="Daily auth token")
    parser.add_argument("--config", required=True, help="Bot config JSON string")
    args = parser.parse_args()

    config = parse_config(args.config)
    asyncio.run(run_bot(args.room_url, args.token, config))


if __name__ == "__main__":
    main()
