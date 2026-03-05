"use client";

import { BotState } from "@/lib/types";

interface DashboardProps {
  botState: BotState;
  latency: number | null;
  isConnected: boolean;
}

const STATE_DISPLAY: Record<
  BotState,
  { label: string; color: string; pulse: boolean }
> = {
  idle: {
    label: "Idle",
    color: "bg-zinc-400",
    pulse: false,
  },
  listening: {
    label: "Listening",
    color: "bg-emerald-500",
    pulse: true,
  },
  thinking: {
    label: "Thinking",
    color: "bg-amber-500",
    pulse: true,
  },
  speaking: {
    label: "Speaking",
    color: "bg-blue-500",
    pulse: true,
  },
};

export default function Dashboard({
  botState,
  latency,
  isConnected,
}: DashboardProps) {
  const display = STATE_DISPLAY[botState];

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="mb-4 text-lg font-semibold tracking-tight">Dashboard</h2>

      {/* Connection Status */}
      <div className="mb-5 flex items-center gap-2 text-sm">
        <span
          className={`inline-block h-2 w-2 rounded-full ${
            isConnected ? "bg-emerald-500" : "bg-zinc-400"
          }`}
        />
        <span className="text-zinc-600 dark:text-zinc-400">
          {isConnected ? "Connected" : "Disconnected"}
        </span>
      </div>

      {/* Bot State Indicator */}
      <div className="mb-5">
        <p className="mb-2 text-sm font-medium text-zinc-500 dark:text-zinc-400">
          Bot State
        </p>
        <div className="flex items-center gap-3">
          <span className="relative flex h-4 w-4">
            {display.pulse && (
              <span
                className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${display.color}`}
              />
            )}
            <span
              className={`relative inline-flex h-4 w-4 rounded-full ${display.color}`}
            />
          </span>
          <span className="text-xl font-semibold">{display.label}</span>
        </div>
      </div>

      {/* Round Trip Latency */}
      <div>
        <p className="mb-2 text-sm font-medium text-zinc-500 dark:text-zinc-400">
          Round Trip Latency
        </p>
        <p className="text-3xl font-bold tabular-nums tracking-tight">
          {latency !== null ? (
            <>
              {(latency * 1000).toFixed(0)}
              <span className="ml-1 text-base font-normal text-zinc-400">
                ms
              </span>
            </>
          ) : (
            <span className="text-zinc-400">&mdash;</span>
          )}
        </p>
        <p className="mt-1 text-xs text-zinc-500">
          Time from user silence to bot audio start
        </p>
      </div>
    </div>
  );
}
