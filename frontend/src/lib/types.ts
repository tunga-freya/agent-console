export interface BotConfig {
  system_prompt: string;
  llm_temperature: number;
  max_tokens: number;
  stt_temperature: number;
  tts_voice: string;
  tts_speed: number;
  tts_temperature: number;
  interruptibility: number;
}

export type BotState = "idle" | "listening" | "thinking" | "speaking";

export interface StartResponse {
  room_url: string;
  token: string;
}

export const CARTESIA_VOICES: { id: string; name: string }[] = [
  { id: "79a125e8-cd45-4c13-8a67-188112f4dd22", name: "Hank (Male, Calm)" },
  { id: "a0e99841-438c-4a64-b679-ae501e7d6091", name: "Barbershop Man" },
  { id: "b7d50908-b17c-442d-ad8d-7c56a5a86992", name: "California Girl" },
  { id: "c45bc5ec-dc68-4feb-8829-6e6b2f236b89", name: "Movie Man" },
  { id: "e3827ec5-697a-4b7c-9571-397f4c850da1", name: "Wizardman" },
  { id: "71a7ad14-091c-4e8e-a314-022ece01c121", name: "British Reading Lady" },
];

export const DEFAULT_CONFIG: BotConfig = {
  system_prompt:
    "You are a helpful voice assistant. Keep your responses concise and natural. Your output will be converted to audio so avoid special characters.",
  llm_temperature: 0.7,
  max_tokens: 150,
  stt_temperature: 0.0,
  tts_voice: "79a125e8-cd45-4c13-8a67-188112f4dd22",
  tts_speed: 1.0,
  tts_temperature: 0.5,
  interruptibility: 0.5,
};
