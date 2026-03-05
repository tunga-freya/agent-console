"use client";

import { useCallback, useState } from "react";
import { RTVIEvent } from "@pipecat-ai/client-js";
import { useRTVIClientEvent } from "@pipecat-ai/client-react";

export function useLatency() {
  const [latency, setLatency] = useState<number | null>(null);

  useRTVIClientEvent(
    RTVIEvent.Metrics,
    useCallback((data: any) => {
      if (data?.ttfb) {
        for (const entry of data.ttfb) {
          if (entry.processor === "tts" && typeof entry.value === "number") {
            setLatency(entry.value);
          }
        }
      }
    }, [])
  );

  useRTVIClientEvent(
    RTVIEvent.Disconnected,
    useCallback(() => setLatency(null), [])
  );

  return latency;
}
