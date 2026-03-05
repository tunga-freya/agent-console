"use client";

import { useCallback, useState } from "react";
import { RTVIEvent } from "@pipecat-ai/client-js";
import { useRTVIClientEvent } from "@pipecat-ai/client-react";
import { BotState } from "@/lib/types";

export function useBotState() {
  const [botState, setBotState] = useState<BotState>("idle");

  useRTVIClientEvent(
    RTVIEvent.BotStartedSpeaking,
    useCallback(() => setBotState("speaking"), [])
  );

  useRTVIClientEvent(
    RTVIEvent.BotStoppedSpeaking,
    useCallback(() => setBotState("listening"), [])
  );

  useRTVIClientEvent(
    RTVIEvent.UserStartedSpeaking,
    useCallback(() => setBotState("listening"), [])
  );

  useRTVIClientEvent(
    RTVIEvent.BotLlmStarted,
    useCallback(() => setBotState("thinking"), [])
  );

  useRTVIClientEvent(
    RTVIEvent.BotReady,
    useCallback(() => setBotState("listening"), [])
  );

  useRTVIClientEvent(
    RTVIEvent.Disconnected,
    useCallback(() => setBotState("idle"), [])
  );

  return botState;
}
