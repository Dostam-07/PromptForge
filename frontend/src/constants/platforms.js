/** AI tools / platforms where prompts can be used */
export const PLATFORMS = [
  { id: "chatgpt", name: "ChatGPT", color: "#10A37F", category: "chat" },
  { id: "claude", name: "Claude", color: "#D97757", category: "chat" },
  { id: "gemini", name: "Gemini", color: "#4285F4", category: "chat" },
  { id: "kimi", name: "Kimi", color: "#6366F1", category: "chat" },
  { id: "perplexity", name: "Perplexity", color: "#20B8CD", category: "chat" },
  { id: "grok", name: "Grok", color: "#E5E5E5", category: "chat" },
  { id: "meta-ai", name: "Meta AI", color: "#0866FF", category: "chat" },
  { id: "midjourney", name: "Midjourney", color: "#5865F2", category: "image" },
  { id: "dalle", name: "DALL·E", color: "#10A37F", category: "image" },
  { id: "stable-diffusion", name: "Stable Diffusion", color: "#A855F7", category: "image" },
  { id: "flux", name: "Flux", color: "#F59E0B", category: "image" },
  { id: "nanobanana", name: "Nanobanana", color: "#FACC15", category: "image" },
  { id: "ideogram", name: "Ideogram", color: "#EC4899", category: "image" },
  { id: "leonardo", name: "Leonardo AI", color: "#8B5CF6", category: "image" },
  { id: "sora", name: "Sora", color: "#10A37F", category: "video" },
  { id: "runway", name: "Runway", color: "#FFFFFF", category: "video" },
  { id: "kling", name: "Kling", color: "#3B82F6", category: "video" },
  { id: "pika", name: "Pika", color: "#F472B6", category: "video" },
  { id: "cursor", name: "Cursor", color: "#A78BFA", category: "code" },
  { id: "copilot", name: "GitHub Copilot", color: "#24292F", category: "code" },
  { id: "antigravity", name: "Antigravity", color: "#34D399", category: "code" },
  { id: "windsurf", name: "Windsurf", color: "#22D3EE", category: "code" },
  { id: "opencode", name: "OpenCode", color: "#F97316", category: "code" },
  { id: "comfyui", name: "ComfyUI", color: "#84CC16", category: "image" },
  { id: "ollama", name: "Ollama", color: "#7C3AED", category: "chat" },
];

export const PLATFORM_MAP = Object.fromEntries(PLATFORMS.map((p) => [p.id, p]));

/** Default best platforms per prompt mode */
export const MODE_PLATFORMS = {
  image: ["midjourney", "stable-diffusion", "flux", "dalle", "nanobanana", "leonardo"],
  video: ["sora", "runway", "kling", "pika"],
  code: ["cursor", "copilot", "antigravity", "opencode", "chatgpt", "claude", "windsurf", "ollama"],
  project: ["chatgpt", "claude", "gemini", "kimi"],
  agent: ["claude", "chatgpt", "antigravity", "cursor", "ollama"],
  creative: ["chatgpt", "claude", "gemini", "kimi"],
  research: ["perplexity", "gemini", "chatgpt", "claude"],
  chat: ["chatgpt", "claude", "gemini", "kimi", "grok", "ollama"],
};

const KEYWORD_PLATFORMS = [
  { keys: ["midjourney", "/imagine", "--ar", "--v 6"], ids: ["midjourney"] },
  { keys: ["stable diffusion", "sdxl", "comfyui"], ids: ["stable-diffusion", "comfyui"] },
  { keys: ["dall-e", "dalle"], ids: ["dalle"] },
  { keys: ["flux"], ids: ["flux"] },
  { keys: ["sora"], ids: ["sora"] },
  { keys: ["runway"], ids: ["runway"] },
  { keys: ["kling"], ids: ["kling"] },
  { keys: ["typescript", "react", "python", "api"], ids: ["cursor", "copilot", "antigravity"] },
  { keys: ["ollama", "llm", "local model"], ids: ["ollama"] },
];

export function resolvePlatformIds(ids) {
  if (!ids?.length) return [];
  return ids
    .map((id) => {
      const lower = String(id).toLowerCase().replace(/\s+/g, "-");
      return PLATFORM_MAP[lower] ? lower : PLATFORMS.find((p) => p.name.toLowerCase() === lower)?.id;
    })
    .filter(Boolean);
}

export function inferPlatforms(mode, promptText = "") {
  const text = (promptText || "").toLowerCase();
  const found = new Set(MODE_PLATFORMS[mode] || MODE_PLATFORMS.chat);

  for (const rule of KEYWORD_PLATFORMS) {
    if (rule.keys.some((k) => text.includes(k))) {
      rule.ids.forEach((id) => found.add(id));
    }
  }

  return [...found].slice(0, 6);
}

export function getPlatform(id) {
  return PLATFORM_MAP[id];
}
