"use client";

import { useState } from "react";
import ConfigPanel from "@/components/ConfigPanel";
import ErrorBoundary from "@/components/ErrorBoundary";
import VoiceSession from "@/components/VoiceSession";
import { BotConfig } from "@/lib/types";

export default function Home() {
  const [activeConfig, setActiveConfig] = useState<BotConfig | null>(null);

  const handleStart = (config: BotConfig) => {
    setActiveConfig(config);
  };

  const handleDisconnect = () => {
    setActiveConfig(null);
  };

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-10">
      <header className="mb-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight">Agent Console</h1>
        <p className="mt-2 text-zinc-500 dark:text-zinc-400">
          Configure and talk to an interruptible voice AI agent
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Left column: Config */}
        <div>
          <ConfigPanel
            onStart={handleStart}
            disabled={activeConfig !== null}
          />
        </div>

        {/* Right column: Session + Dashboard */}
        <div>
          {activeConfig ? (
            <ErrorBoundary>
              <VoiceSession
                config={activeConfig}
                onDisconnect={handleDisconnect}
              />
            </ErrorBoundary>
          ) : (
            <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-zinc-300 p-12 text-center text-zinc-400 dark:border-zinc-700">
              <div>
                <p className="text-lg font-medium">No active session</p>
                <p className="mt-1 text-sm">
                  Configure the bot and click &ldquo;Start Voice Session&rdquo;
                  to begin
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
