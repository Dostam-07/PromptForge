/**
 * Generates 100 example prompts per mode → src/data/library-examples.json
 * Run: node scripts/generate-library.mjs
 */
import { writeFileSync, mkdirSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dir = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dir, "../src/data/library-examples.json");

const MODES = ["image", "video", "code", "project", "agent", "creative", "research", "chat"];

const TEMPLATES = {
  image: {
    subjects: ["portrait of a warrior", "futuristic cityscape", "cozy cabin interior", "mythical dragon", "fashion model", "astronaut on Mars", "underwater coral reef", "steampunk airship", "samurai in rain", "enchanted forest"],
    styles: ["photorealistic", "oil painting", "anime", "cinematic", "watercolor", "3D render", "film noir", "surrealist", "minimalist", "hyperdetailed"],
    lighting: ["golden hour", "neon rim light", "soft diffused", "dramatic chiaroscuro", "bioluminescent", "overcast", "studio strobe", "moonlit", "candlelit", "volumetric god rays"],
    platforms: ["midjourney", "stable-diffusion", "flux", "dalle", "nanobanana", "leonardo"],
  },
  video: {
    scenes: ["ocean waves at sunset", "car chase through city", "dancer in spotlight", "time-lapse of clouds", "chef plating food", "rocket launch", "cat waking up", "rain on window", "crowd at concert", "hiker on mountain"],
    cameras: ["slow dolly in", "handheld tracking", "aerial drone orbit", "static wide shot", "crane up reveal", "POV walk", "macro close-up", "whip pan", "steadicam follow", "zoom out reveal"],
    platforms: ["sora", "runway", "kling", "pika"],
  },
  code: {
    tasks: ["REST API endpoint", "React dashboard", "auth middleware", "data pipeline", "unit test suite", "CLI tool", "WebSocket chat", "form validation", "database migration", "CI workflow"],
    stacks: ["TypeScript/Node", "Python/FastAPI", "React/Next.js", "Go", "Rust", "Vue/Nuxt", "Django", "Express", "Flutter", "SQLAlchemy"],
    platforms: ["cursor", "copilot", "opencode", "antigravity", "claude", "chatgpt"],
  },
  project: {
    products: ["task manager", "e-learning platform", "fintech app", "social network", "IoT dashboard", "HR tool", "marketplace", "health tracker", "CRM", "analytics SaaS"],
    platforms: ["chatgpt", "claude", "gemini"],
  },
  agent: {
    roles: ["customer support bot", "code review agent", "research assistant", "sales qualifier", "tutor agent", "DevOps copilot", "data analyst agent", "writing coach", "scheduling agent", "security auditor"],
    platforms: ["claude", "chatgpt", "antigravity", "cursor"],
  },
  creative: {
    genres: ["sci-fi short story", "romance scene", "thriller opening", "fantasy quest", "historical drama", "horror vignette", "comedy sketch", "poetry sequence", "memoir excerpt", "dialogue scene"],
    platforms: ["chatgpt", "claude", "gemini", "kimi"],
  },
  research: {
    topics: ["climate policy", "AI ethics", "market trends", "medical treatment", "urban planning", "cybersecurity", "education reform", "supply chain", "renewable energy", "consumer behavior"],
    platforms: ["perplexity", "gemini", "chatgpt", "claude"],
  },
  chat: {
    intents: ["explain like I'm five", "debate both sides", "step-by-step tutorial", "compare options", "brainstorm ideas", "summarize article", "roleplay expert", "debug my thinking", "weekly plan", "interview prep"],
    platforms: ["chatgpt", "claude", "gemini", "kimi", "grok"],
  },
};

function buildExample(mode, i) {
  const t = TEMPLATES[mode];
  const id = `${mode}-${String(i + 1).padStart(3, "0")}`;
  const pi = i % 10;
  const platform = t.platforms[i % t.platforms.length];

  switch (mode) {
    case "image": {
      const raw = `${t.subjects[pi]}, ${t.styles[(i + 3) % 10]} style`;
      const enhanced = `/imagine prompt: ${t.subjects[pi]}, ${t.lighting[(i + 2) % 10]}, ${t.styles[(i + 3) % 10]}, intricate detail, 8K, sharp focus --ar ${i % 2 ? "16:9" : "3:4"} --v 6.1 --style raw`;
      const negative = "blurry, watermark, lowres, deformed, bad anatomy, oversaturated";
      return { id, mode, name: `Image: ${t.subjects[pi]}`, raw_prompt: raw, enhanced_prompt: enhanced, negative_prompt: negative, platforms: [platform, "midjourney"], example: true };
    }
    case "video": {
      const raw = `${t.scenes[pi]}`;
      const enhanced = `${t.cameras[(i + 1) % 10]}, ${t.scenes[pi]}, cinematic lighting, ${4 + (i % 6)} seconds, 24fps, shallow depth of field, moody atmosphere`;
      return { id, mode, name: `Video: ${t.scenes[pi]}`, raw_prompt: raw, enhanced_prompt: enhanced, negative_prompt: "static image, jitter, low quality", platforms: [platform], example: true };
    }
    case "code": {
      const raw = `build a ${t.tasks[pi]}`;
      const enhanced = `Create a production-ready ${t.tasks[pi]} using ${t.stacks[(i + 2) % 10]}.\n\nRequirements:\n- Strong typing and input validation\n- Error handling with meaningful messages\n- Unit tests for core logic\n- README with setup steps\n\nEdge cases: empty input, network failure, auth expiry.\nOutput: complete implementation with file structure.`;
      return { id, mode, name: `Code: ${t.tasks[pi]}`, raw_prompt: raw, enhanced_prompt: enhanced, platforms: [platform], example: true };
    }
    case "project": {
      const raw = `${t.products[pi]} for small teams`;
      const enhanced = `Write a PRD for a ${t.products[pi]} targeting small teams (5-50 users).\n\nInclude: problem statement, personas, MoSCoW features, tech stack, 3-month roadmap, KPIs, risks, out-of-scope.`;
      return { id, mode, name: `PRD: ${t.products[pi]}`, raw_prompt: raw, enhanced_prompt: enhanced, platforms: [platform], example: true };
    }
    case "agent": {
      const raw = `${t.roles[pi]}`;
      const enhanced = `You are a ${t.roles[pi]}.\n\nCapabilities: answer FAQs, escalate when confidence < 80%, log interactions.\nConstraints: no legal/medical advice, stay on-brand, cite sources.\nOutput: JSON { reply, confidence, escalate }.\nTools: knowledge base search, ticket API.`;
      return { id, mode, name: `Agent: ${t.roles[pi]}`, raw_prompt: raw, enhanced_prompt: enhanced, platforms: [platform], example: true };
    }
    case "creative": {
      const raw = `write a ${t.genres[pi]}`;
      const enhanced = `Write a ${t.genres[pi]} (800-1200 words).\nPOV: third person limited. Tone: ${["lyrical", "gritty", "whimsical", "tense"][i % 4]}.\nInclude sensory details, clear conflict arc, satisfying turn in final paragraph.`;
      return { id, mode, name: `Creative: ${t.genres[pi]}`, raw_prompt: raw, enhanced_prompt: enhanced, platforms: [platform], example: true };
    }
    case "research": {
      const raw = `research ${t.topics[pi]}`;
      const enhanced = `Research ${t.topics[pi]}.\n\nScope: last 5 years, global perspective.\nMethod: academic + industry sources.\nOutput: executive summary, 5 key findings, counterarguments, bibliography (APA).\nDepth: intermediate, actionable recommendations.`;
      return { id, mode, name: `Research: ${t.topics[pi]}`, raw_prompt: raw, enhanced_prompt: enhanced, platforms: [platform], example: true };
    }
    case "chat": {
      const raw = `help me with ${t.intents[pi]}`;
      const enhanced = `I need you to ${t.intents[pi]}.\n\nContext: [add your situation]\nFormat: bullet points, max 300 words.\nTone: friendly expert.\nDo NOT: be vague or skip examples.`;
      return { id, mode, name: `Chat: ${t.intents[pi]}`, raw_prompt: raw, enhanced_prompt: enhanced, platforms: [platform], example: true };
    }
    default:
      return null;
  }
}

const examples = [];
for (const mode of MODES) {
  for (let i = 0; i < 100; i++) {
    examples.push(buildExample(mode, i));
  }
}

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify({ version: 1, count: examples.length, examples }));
console.log(`Wrote ${examples.length} examples to ${OUT}`);
