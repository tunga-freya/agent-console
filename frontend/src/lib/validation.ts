import { z } from "zod";

export const botConfigSchema = z.object({
  system_prompt: z
    .string()
    .min(1, "System prompt is required")
    .max(4000, "System prompt must be under 4000 characters"),
  llm_temperature: z.number().min(0).max(2),
  max_tokens: z.number().int().min(1).max(4096),
  stt_temperature: z.number().min(0).max(1),
  tts_voice: z.string().min(1, "Voice selection is required"),
  tts_speed: z.number().min(0.5).max(2.0),
  tts_temperature: z.number().min(0).max(1),
  interruptibility: z.number().min(0).max(1),
});

export type BotConfigSchema = z.infer<typeof botConfigSchema>;
