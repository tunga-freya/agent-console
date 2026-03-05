"use client";

import { useCallback, useMemo, useState } from "react";
import { PipecatClient, RTVIEvent, TransportState } from "@pipecat-ai/client-js";
import { DailyTransport } from "@pipecat-ai/daily-transport";
import {
  PipecatClientAudio,
  PipecatClientProvider,
  useRTVIClientEvent,
  usePipecatClient,
  usePipecatClientTransportState,
  VoiceVisualizer,
} from "@pipecat-ai/client-react";
import { BotConfig } from "@/lib/types";
import { useBotState } from "@/hooks/useBotState";
import { useLatency } from "@/hooks/useLatency";
import Dashboard from "./Dashboard";

interface VoiceSessionProps {
  config: BotConfig;
  onDisconnect: () => void;
}

function SessionInner({ config, onDisconnect }: VoiceSessionProps) {
  const pcClient = usePipecatClient();
  const transportState = usePipecatClientTransportState();
  const botState = useBotState();
  const latency = useLatency();
  const [error, setError] = useState<string | null>(null);

  const isConnected =
    transportState === "ready" ||
    transportState === "connected" ||
    transportState === "authenticating";

  const isConnecting = transportState === "authenticating" || transportState === "connecting";

  useRTVIClientEvent(
    RTVIEvent.Error,
    useCallback(
      (msg: any) => {
        console.error("RTVI error:", msg);
        setError(typeof msg === "string" ? msg : "A connection error occurred");
      },
      []
    )
  );

  useRTVIClientEvent(
    RTVIEvent.Disconnected,
    useCallback(() => {
      onDisconnect();
    }, [onDisconnect])
  );

  const handleConnect = useCallback(async () => {
    if (!pcClient) return;
    setError(null);

    try {
      await pcClient.startBotAndConnect({
        endpoint: "/api/start",
        requestData: config,
      });
    } catch (err) {
      console.error("Connection failed:", err);
      setError(err instanceof Error ? err.message : "Failed to connect");
    }
  }, [pcClient, config]);

  const handleDisconnect = useCallback(async () => {
    if (!pcClient) return;
    try {
      await pcClient.disconnect();
    } catch (err) {
      console.error("Disconnect error:", err);
    }
  }, [pcClient]);

  return (
    <div className="space-y-5">
      <Dashboard
        botState={botState}
        latency={latency}
        isConnected={isConnected}
      />

      {/* Audio Visualizer */}
      {isConnected && (
        <div className="flex items-center justify-center gap-8 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="text-center">
            <p className="mb-2 text-xs font-medium text-zinc-500">You</p>
            <VoiceVisualizer
              participantType="local"
              barWidth={4}
              barGap={2}
              barCount={12}
              barMaxHeight={40}
              barColor="#3b82f6"
              barOrigin="bottom"
            />
          </div>
          <div className="text-center">
            <p className="mb-2 text-xs font-medium text-zinc-500">Bot</p>
            <VoiceVisualizer
              participantType="bot"
              barWidth={4}
              barGap={2}
              barCount={12}
              barMaxHeight={40}
              barColor="#10b981"
              barOrigin="bottom"
            />
          </div>
        </div>
      )}

      {/* Error display */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Connect / Disconnect button */}
      <div className="flex gap-3">
        {!isConnected && !isConnecting ? (
          <button
            onClick={handleConnect}
            className="flex-1 rounded-xl bg-emerald-600 px-4 py-2.5 font-medium text-white transition hover:bg-emerald-700"
          >
            Connect
          </button>
        ) : (
          <button
            onClick={handleDisconnect}
            disabled={isConnecting}
            className="flex-1 rounded-xl bg-red-600 px-4 py-2.5 font-medium text-white transition hover:bg-red-700 disabled:opacity-50"
          >
            {isConnecting ? "Connecting..." : "Disconnect"}
          </button>
        )}
      </div>

      <PipecatClientAudio />
    </div>
  );
}

export default function VoiceSession({ config, onDisconnect }: VoiceSessionProps) {
  const client = useMemo(
    () =>
      new PipecatClient({
        transport: new DailyTransport(),
        enableMic: true,
        enableCam: false,
      }),
    []
  );

  return (
    <PipecatClientProvider client={client}>
      <SessionInner config={config} onDisconnect={onDisconnect} />
    </PipecatClientProvider>
  );
}
