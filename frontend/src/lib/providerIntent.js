import { PLATFORMS, PLATFORM_MAP, resolvePlatformIds } from "../constants/platforms";
import { MODES } from "../constants/modes";

const ALIASES = {
  chatgpt: ["chatgpt", "chat gpt", "gpt", "openai"],
  claude: ["claude", "anthropic"],
  gemini: ["gemini", "google gemini", "bard"],
  kimi: ["kimi", "moonshot"],
  perplexity: ["perplexity"],
  grok: ["grok", "xai"],
  "meta-ai": ["meta ai", "meta-ai"],
  ollama: ["ollama", "llama", "llm", "local model"],
  midjourney: ["midjourney", "mj"],
  dalle: ["dalle", "dall-e", "dall·e"],
  "stable-diffusion": ["stable diffusion", "sdxl", "sd "],
  flux: ["flux"],
  nanobanana: ["nanobanana", "nano banana"],
  ideogram: ["ideogram"],
  leonardo: ["leonardo"],
  comfyui: ["comfyui", "comfy ui"],
  sora: ["sora"],
  runway: ["runway"],
  kling: ["kling"],
  pika: ["pika"],
  cursor: ["cursor"],
  copilot: ["copilot", "github copilot"],
  antigravity: ["antigravity", "anti gravity"],
  windsurf: ["windsurf", "cascade"],
  opencode: ["opencode", "open code", "open-code"],
};

export function findPlatformInText(text) {
  const lower = text.toLowerCase();
  for (const [id, aliases] of Object.entries(ALIASES)) {
    for (const alias of aliases) {
      if (lower.includes(alias)) return id;
    }
  }
  const resolved = resolvePlatformIds(
    lower.split(/[\s,/]+/).filter((t) => t.length > 2)
  );
  return resolved[0] || null;
}

const PROMPT_REQUEST_RE =
  /\b(give me|create|write|generate|make|build|craft|need|want)\b.{0,30}\b(prompt|prompts)\b/i;

const FOR_PROVIDER_RE =
  /\b(?:prompt\s+)?for\s+([a-z0-9\s\-·.]+?)(?:\s*[.?!]|$)/i;

const TAILOR_RE = /\b(tailor(?:ed)?|optimiz(?:e|ed)|format)\b.{0,20}\b(for|to)\b/i;

export function wantsProviderPrompt(text) {
  return (
    PROMPT_REQUEST_RE.test(text) ||
    FOR_PROVIDER_RE.test(text) ||
    TAILOR_RE.test(text) ||
    /\bprompt\s+for\b/i.test(text)
  );
}

export function parseProviderIntent(text) {
  const trimmed = text.trim();
  let platform = null;

  const forMatch = trimmed.match(FOR_PROVIDER_RE);
  if (forMatch) {
    platform = findPlatformInText(forMatch[1]);
  }
  if (!platform) platform = findPlatformInText(trimmed);

  const wantsPrompt = wantsProviderPrompt(trimmed);

  return { platform, wantsPrompt, text: trimmed };
}

/** Infer prompt mode from platform category */
export function platformToMode(platformId) {
  const p = PLATFORM_MAP[platformId];
  if (!p) return "chat";
  const map = {
    image: "image",
    video: "video",
    code: "code",
    chat: "chat",
  };
  return map[p.category] || "chat";
}

export function slashPlatformToken(token) {
  if (!token) return null;
  const lower = token.toLowerCase();
  if (MODES.find((m) => m.id === lower || m.pill.toLowerCase() === lower)) return null;
  return findPlatformInText(lower) || PLATFORM_MAP[lower.replace(/\s+/g, "-")]?.id || null;
}
