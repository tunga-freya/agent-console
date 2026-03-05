"use client";

import { useState } from "react";
import {
  BotConfig,
  CARTESIA_VOICES,
  DEFAULT_CONFIG,
} from "@/lib/types";
import { botConfigSchema } from "@/lib/validation";

interface ConfigPanelProps {
  onStart: (config: BotConfig) => void;
  disabled?: boolean;
}

export default function ConfigPanel({ onStart, disabled }: ConfigPanelProps) {
  const [config, setConfig] = useState<BotConfig>(DEFAULT_CONFIG);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleChange = <K extends keyof BotConfig>(
    key: K,
    value: BotConfig[K]
  ) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = botConfigSchema.safeParse(config);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        const field = issue.path[0] as string;
        fieldErrors[field] = issue.message;
      });
      setErrors(fieldErrors);
      return;
    }
    setErrors({});
    onStart(result.data);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
    >
      <h2 className="text-lg font-semibold tracking-tight">Bot Configuration</h2>

      {/* System Prompt */}
      <fieldset>
        <label htmlFor="system_prompt" className="label-text">
          LLM System Prompt
        </label>
        <textarea
          id="system_prompt"
          rows={3}
          className="input-field resize-y"
          value={config.system_prompt}
          onChange={(e) => handleChange("system_prompt", e.target.value)}
          disabled={disabled}
        />
        {errors.system_prompt && (
          <p className="error-text">{errors.system_prompt}</p>
        )}
      </fieldset>

      {/* LLM Temperature */}
      <fieldset>
        <label htmlFor="llm_temperature" className="label-text">
          LLM Temperature{" "}
          <span className="text-zinc-400">{config.llm_temperature.toFixed(1)}</span>
        </label>
        <input
          id="llm_temperature"
          type="range"
          min={0}
          max={2}
          step={0.1}
          className="slider"
          value={config.llm_temperature}
          onChange={(e) =>
            handleChange("llm_temperature", parseFloat(e.target.value))
          }
          disabled={disabled}
        />
      </fieldset>

      {/* Max Tokens */}
      <fieldset>
        <label htmlFor="max_tokens" className="label-text">
          Max Tokens
        </label>
        <input
          id="max_tokens"
          type="number"
          min={1}
          max={4096}
          className="input-field"
          value={config.max_tokens}
          onChange={(e) =>
            handleChange("max_tokens", parseInt(e.target.value) || 1)
          }
          disabled={disabled}
        />
        {errors.max_tokens && (
          <p className="error-text">{errors.max_tokens}</p>
        )}
      </fieldset>

      {/* STT Temperature */}
      <fieldset>
        <label htmlFor="stt_temperature" className="label-text">
          STT Temperature{" "}
          <span className="text-zinc-400">{config.stt_temperature.toFixed(1)}</span>
        </label>
        <input
          id="stt_temperature"
          type="range"
          min={0}
          max={1}
          step={0.1}
          className="slider"
          value={config.stt_temperature}
          onChange={(e) =>
            handleChange("stt_temperature", parseFloat(e.target.value))
          }
          disabled={disabled}
        />
      </fieldset>

      {/* TTS Voice */}
      <fieldset>
        <label htmlFor="tts_voice" className="label-text">
          TTS Voice
        </label>
        <select
          id="tts_voice"
          className="input-field"
          value={config.tts_voice}
          onChange={(e) => handleChange("tts_voice", e.target.value)}
          disabled={disabled}
        >
          {CARTESIA_VOICES.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>
      </fieldset>

      {/* TTS Speed */}
      <fieldset>
        <label htmlFor="tts_speed" className="label-text">
          TTS Speed{" "}
          <span className="text-zinc-400">{config.tts_speed.toFixed(1)}x</span>
        </label>
        <input
          id="tts_speed"
          type="range"
          min={0.5}
          max={2}
          step={0.1}
          className="slider"
          value={config.tts_speed}
          onChange={(e) =>
            handleChange("tts_speed", parseFloat(e.target.value))
          }
          disabled={disabled}
        />
      </fieldset>

      {/* TTS Temperature */}
      <fieldset>
        <label htmlFor="tts_temperature" className="label-text">
          TTS Temperature{" "}
          <span className="text-zinc-400">{config.tts_temperature.toFixed(1)}</span>
        </label>
        <input
          id="tts_temperature"
          type="range"
          min={0}
          max={1}
          step={0.1}
          className="slider"
          value={config.tts_temperature}
          onChange={(e) =>
            handleChange("tts_temperature", parseFloat(e.target.value))
          }
          disabled={disabled}
        />
      </fieldset>

      {/* Interruptibility */}
      <fieldset>
        <label htmlFor="interruptibility" className="label-text">
          Interruptibility{" "}
          <span className="text-zinc-400">
            {Math.round(config.interruptibility * 100)}%
          </span>
        </label>
        <input
          id="interruptibility"
          type="range"
          min={0}
          max={1}
          step={0.05}
          className="slider"
          value={config.interruptibility}
          onChange={(e) =>
            handleChange("interruptibility", parseFloat(e.target.value))
          }
          disabled={disabled}
        />
        <p className="mt-1 text-xs text-zinc-500">
          0% = bot cannot be interrupted &middot; 100% = immediate interruption
        </p>
      </fieldset>

      <button
        type="submit"
        disabled={disabled}
        className="w-full rounded-xl bg-blue-600 px-4 py-2.5 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {disabled ? "Session Active..." : "Start Voice Session"}
      </button>
    </form>
  );
}
