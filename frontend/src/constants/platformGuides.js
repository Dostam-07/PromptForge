/** Per-provider formatting rules injected into enhancement */
export const PLATFORM_GUIDES = {
  chatgpt: `Tailor for ChatGPT: clear sections, numbered steps when helpful, specify desired output format. Works well with role + task + constraints structure.`,

  claude: `Tailor for Claude: precise system-style instructions, explicit constraints and guardrails, optional XML tags (<instructions>, <context>), articulate reasoning expectations and output schema.`,

  gemini: `Tailor for Google Gemini: structured markdown, bullet goals, context blocks, specify multimodal needs if any.`,

  kimi: `Tailor for Kimi (Moonshot): long-context friendly, include background section, Chinese/English bilingual labels OK, detailed step breakdown.`,

  perplexity: `Tailor for Perplexity: research-oriented, ask for citations, specify sources preference, include date range and depth.`,

  grok: `Tailor for Grok: conversational but direct, concise constraints, real-time/recent info requests when relevant.`,

  "meta-ai": `Tailor for Meta AI: casual-clear tone, short paragraphs, explicit deliverable.`,

  midjourney: `Tailor for Midjourney v6: comma-separated descriptors, no full sentences, include --ar, --v 6.1, --style raw or stylize, camera/lens terms, artist refs. Start with /imagine prompt:`,

  dalle: `Tailor for DALL·E 3: natural language paragraph, vivid adjectives, specify style (photo, illustration, 3D), aspect ratio in words.`,

  "stable-diffusion": `Tailor for Stable Diffusion/SDXL: weight syntax (term:1.2), quality tokens (masterpiece, best quality), BREAK sections, detailed negative prompt with SD banlist.`,

  flux: `Tailor for Flux: natural descriptive prose, lighting and material detail, avoid MJ parameters.`,

  nanobanana: `Tailor for Nanobanana: compact vivid scene description, strong style/mood keywords, mobile-friendly length, clear subject + environment + lighting + palette.`,

  ideogram: `Tailor for Ideogram: typography-friendly if text needed, graphic design terms, flat/vector or poster style cues.`,

  leonardo: `Tailor for Leonardo AI: model-friendly tokens, Alchemy style refs, contrast and detail level, preset style name if applicable.`,

  comfyui: `Tailor for ComfyUI workflows: node-friendly positive/negative split, LoRA trigger words, resolution hints (1024x1024).`,

  sora: `Tailor for OpenAI Sora: cinematic prose, shot list feel, duration seconds, physics/motion clarity, one scene per prompt.`,

  runway: `Tailor for Runway Gen-3: motion verbs first, camera direction, 4-10 second clip scope, style reference.`,

  kling: `Tailor for Kling AI: action-forward description, temporal flow, Chinese/English OK, aspect ratio mention.`,

  pika: `Tailor for Pika: short dynamic clip, single action beat, style adjective, -motion emphasis.`,

  cursor: `Tailor for Cursor IDE agent: @file references style, explicit tech stack, acceptance criteria, "do not modify" boundaries, test commands.`,

  copilot: `Tailor for GitHub Copilot: inline task comment style, function signature first, language-specific idioms, minimal prose.`,

  antigravity: `Tailor for Google Antigravity agent: agentic task decomposition, tool/MCP mentions, verification steps, browser/terminal actions explicit.`,

  windsurf: `Tailor for Windsurf Cascade: flow-aware instructions, cascade steps, codebase context placeholders, run/debug commands.`,

  opencode: `Tailor for OpenCode: agent-oriented coding prompt with repo context, explicit file paths, shell commands, PR-sized scope, verification checklist, TypeScript/Python idioms as needed.`,
};

export function getPlatformGuide(platformId) {
  return PLATFORM_GUIDES[platformId] || "";
}
