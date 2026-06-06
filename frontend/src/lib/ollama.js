import { META_PROMPTS, MODES, PLATFORM_HINT, BRAINSTORM_MODE, PRD_SYSTEM_PROMPT } from "../constants/modes";
import { inferPlatforms, resolvePlatformIds } from "../constants/platforms";
import { getPlatformGuide } from "../constants/platformGuides";

const OLLAMA_URL = import.meta.env.DEV ? "/ollama" : "http://localhost:11434";
const REQUEST_TIMEOUT_MS = 900000; // 15 min max (local models can be slow)

const EMBED_PATTERNS = ["embed", "nomic-embed"];

export function isChatModel(name) {
  const lower = name.toLowerCase();
  return !EMBED_PATTERNS.some((p) => lower.includes(p));
}

export async function fetchModels() {
  const res = await fetch(`${OLLAMA_URL}/api/tags`);
  if (!res.ok) throw new Error("Cannot reach Ollama");
  const data = await res.json();
  return (data.models || []).map((m) => m.name).filter(isChatModel);
}

const MODE_DEFAULTS = {
  image: ["qwen3:4b", "llama3.2:3b", "hermes3:8b"],
  video: ["qwen3:4b", "hermes3:8b"],
  code: ["qwen2.5-coder:1.5b", "qwen2.5-coder:7b", "devstral-small-2:latest"],
  project: ["qwen3:4b", "llama3.2:3b", "hermes3:8b", "devstral-small-2:latest"],
  agent: ["qwen3:4b", "devstral-small-2:latest", "hermes3:8b"],
  creative: ["qwen3:4b", "llama3.2:3b", "hermes3:8b"],
  research: ["deepseek-r1:1.5b", "qwen3:4b", "deepseek-r1:7b", "hermes3:8b"],
  chat: ["qwen3:4b", "llama3.2:3b", "qwen3:1.7b", "hermes3:8b"],
};

const MODE_OPTIONS = {
  image: { num_predict: 2048, temperature: 0.9 },
  video: { num_predict: 2048, temperature: 0.85 },
  code: { num_predict: 4096, temperature: 0.5 },
  project: { num_predict: 4096, temperature: 0.6 },
  agent: { num_predict: 4096, temperature: 0.6 },
  creative: { num_predict: 2048, temperature: 0.85 },
  research: { num_predict: 4096, temperature: 0.5 },
  chat: { num_predict: 2048, temperature: 0.7 },
};

export function pickDefaultModel(available) {
  const prefs = ["qwen3:4b", "llama3.2:3b", "qwen3:1.7b", "deepseek-r1:1.5b", "hermes3:8b", "deepseek-r1:7b"];
  for (const pref of prefs) {
    const match = available.find((m) => m === pref || m.startsWith(pref.split(":")[0]));
    if (match) return match;
  }
  return available[0] || "";
}

export function pickModelForMode(mode, available) {
  if (!mode) return pickDefaultModel(available);
  const prefs = MODE_DEFAULTS[mode] || MODE_DEFAULTS.chat;
  for (const pref of prefs) {
    const match = available.find((m) => m === pref || m.startsWith(pref.split(":")[0]));
    if (match) return match;
  }
  return available[0] || "";
}

export function extractJson(raw) {
  if (!raw) return null;
  const cleaned = raw.replace(/```json\s*/gi, "").replace(/```/g, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function parseEnhanced(dataOrRaw, fallbackRaw, mode = null, targetPlatform = null) {
  const parsed =
    typeof dataOrRaw === "string" ? extractJson(dataOrRaw) : dataOrRaw;
  if (!parsed) {
    const text = typeof dataOrRaw === "string" ? dataOrRaw : fallbackRaw || "";
    const platforms = targetPlatform ? [targetPlatform] : inferPlatforms(mode, text);
    return { prompt: text, added_elements: [], notes: null, platforms, targetPlatform };
  }
  const prompt = parsed.positive_prompt || parsed.prompt || fallbackRaw || "";
  const fromModel = resolvePlatformIds(parsed.best_for || parsed.platforms);
  let platforms = fromModel.length ? fromModel : inferPlatforms(mode, prompt);
  if (targetPlatform && !platforms.includes(targetPlatform)) {
    platforms = [targetPlatform, ...platforms.filter((p) => p !== targetPlatform)].slice(0, 6);
  }
  return {
    prompt,
    negative_prompt: parsed.negative_prompt || null,
    added_elements: parsed.added_elements || [],
    notes: parsed.notes || null,
    platforms,
    targetPlatform: targetPlatform || platforms[0] || null,
  };
}

function friendlyError(err) {
  if (err?.name === "AbortError") {
    return new Error(
      "Request timed out. The model is too slow for this task — try a smaller model (e.g. qwen3:1.7b or llama3.2:3b) or wait for Ollama to finish loading."
    );
  }
  const msg = err?.message || String(err);
  if (msg.includes("aborted") || msg.includes("AbortError")) {
    return new Error(
      "Connection interrupted (likely a network timeout). Retry with a smaller model or shorter output."
    );
  }
  if (msg.includes("Failed to fetch") || msg.includes("NetworkError")) {
    return new Error("Cannot reach Ollama. Start it with: ollama serve");
  }
  return err instanceof Error ? err : new Error(msg);
}

export async function ollamaChat(model, messages, onToken, options = {}) {
  const body = { model, messages, options };
  if (onToken) {
    body.stream = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort("timeout"), REQUEST_TIMEOUT_MS);

    try {
      const res = await fetch(`${OLLAMA_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.text();
        throw new Error(err || `Ollama error ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let fullContent = "";
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const data = JSON.parse(line);
            if (data.message?.content) {
              fullContent += data.message.content;
              onToken(fullContent);
            }
          } catch { /* skip partial lines */ }
        }
      }
      // Process remaining buffer
      if (buffer.trim()) {
        try {
          const data = JSON.parse(buffer);
          if (data.message?.content) {
            fullContent += data.message.content;
            onToken(fullContent);
          }
        } catch { /* ignore */ }
      }

      return fullContent;
    } catch (err) {
      throw friendlyError(err);
    } finally {
      clearTimeout(timer);
    }
  }

  body.stream = false;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort("timeout"), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = await res.text();
      throw new Error(err || `Ollama error ${res.status}`);
    }
    const data = await res.json();
    return data.message?.content || "";
  } catch (err) {
    throw friendlyError(err);
  } finally {
    clearTimeout(timer);
  }
}

const BRAINSTORM_SYSTEM_FULL = `You are a creative brainstorming partner in PromptForge — a local AI prompt enhancement studio.

Your role:
1. Help the user explore and clarify their idea by identifying their core goal.
2. Ask ONE focused clarifying question per turn to guide the conversation.
3. Surface unstated constraints, assumptions, or preferences the user might not have considered.
4. Keep responses concise — target under 120 words — to maintain a back-and-forth exploratory rhythm.
5. When the user seems ready to generate, encourage them to use /image, /code, or other prompt mode slash commands.
6. EXPLICITLY AVOID writing a final production prompt. Your job is to explore and clarify, not to output the enhanced prompt.
7. Be encouraging, practical, and focused on extracting what the user truly wants.

Never write the final prompt yourself. That's the enhancement engine's job.`;

function chatSystemPrompt(mode, targetPlatform, isBrainstorm = false) {
  if (isBrainstorm) return BRAINSTORM_SYSTEM_FULL;

  let base = `You are a helpful, friendly AI assistant in PromptForge.
Have natural conversations, answer questions, and help think through ideas.
Be concise and practical. Keep responses conversational — do NOT generate structured documents, lists of features, or technical specs.
The app has a separate enhancement engine that handles prompt/PRD generation. Your job is only to discuss ideas naturally.`;
  if (mode) {
    const info = MODES.find((m) => m.id === mode);
    base += `\n\nThe user is in **${info?.label || mode}** mode. If they ask about generating a prompt, just discuss their idea conversationally — do NOT write a draft prompt or spec.`;
  }
  if (targetPlatform) {
    const guide = getPlatformGuide(targetPlatform);
    base += `\n\nTarget platform: **${targetPlatform}**. When they ask about it, discuss naturally without writing the actual prompt.${guide ? `\n${guide}` : ""}`;
  }
  base += `\n\nCRITICAL: Never write a final prompt, PRD, or structured document yourself. The app's "Prompt it" or "/prd" commands handle generation through a dedicated engine. Keep all responses in natural conversational language.`;
  return base;
}

export async function brainstorm(model, history, mode = null, targetPlatform = null, isBrainstorm = false) {
  const messages = [
    { role: "system", content: chatSystemPrompt(mode, targetPlatform, isBrainstorm) },
    ...history.map((m) => ({ role: m.role, content: m.content })),
  ];
  return ollamaChat(model, messages);
}

export async function brainstormStream(model, history, onToken, mode = null, targetPlatform = null, isBrainstorm = false) {
  const messages = [
    { role: "system", content: chatSystemPrompt(mode, targetPlatform, isBrainstorm) },
    ...history.map((m) => ({ role: m.role, content: m.content })),
  ];
  return ollamaChat(model, messages, onToken);
}

const CONVERSATION_PREFIX = `Based on the conversation below, synthesize ONE production-quality prompt.
Use discussed details and constraints. Do not invent requirements the user did not imply.`;

export async function enhancePrompt({
  model,
  mode,
  rawPrompt,
  conversation,
  fileContext,
  targetPlatform = null,
  extraInstructions = "",
  onToken,
}) {
  if (!mode) throw new Error("Pick a prompt mode first (/image, /code, etc.)");

  let system = `You are an expert prompt engineer. Your output quality directly determines the quality of the AI's response. Always be maximally verbose, specific, and comprehensive — never short or generic.\n\n${META_PROMPTS[mode] || META_PROMPTS.chat}\n${PLATFORM_HINT}`;

  if (targetPlatform) {
    const guide = getPlatformGuide(targetPlatform);
    system += `\n\nIMPORTANT: Tailor this prompt specifically for **${targetPlatform}**.
${guide}
Set best_for to ["${targetPlatform}"] as the primary platform. Format the prompt exactly how ${targetPlatform} expects it.`;
  }

  let userMsg;
  if (conversation?.length) {
    const convText = conversation.map((m) => `${m.role.toUpperCase()}: ${m.content}`).join("\n");
    userMsg = `${CONVERSATION_PREFIX}\n\n--- Conversation ---\n${convText}`;
  } else {
    userMsg = rawPrompt;
  }

  if (fileContext) userMsg += `\n\nContext:\n${fileContext}`;
  if (extraInstructions) userMsg += `\n\nAdditional requirements — integrate these thoroughly:\n${extraInstructions}`;

  const options = { ...MODE_OPTIONS[mode] };
  if (extraInstructions) options.num_predict = Math.max(options.num_predict || 2048, 3072);

  const raw = await ollamaChat(model, [
    { role: "system", content: system },
    { role: "user", content: userMsg },
  ], onToken || null, options);

  return parseEnhanced(raw, raw, mode, targetPlatform);
}

const CLARIFY_SYSTEM_PROMPT = `You are a prompt refinement specialist. The user wants to create a production-quality prompt but their initial description is vague.
Generate 4-5 focused clarifying questions that will help you build the perfect prompt.
Each question should target a specific dimension: style, subject details, environment, mood, technical requirements, audience, or constraints.
Output ONLY valid JSON array: ["Question 1?", "Question 2?", "Question 3?", "Question 4?", "Question 5?"]
Do not include any other text.`;

const CLARIFY_THRESHOLD = 40; // character count — below this, always clarify

export function needsClarification(text) {
  if (!text || text.trim().length < CLARIFY_THRESHOLD) return true;
  const words = text.trim().split(/\s+/).length;
  return words < 10;
}

export async function generateClarifyingQuestions(model, mode, prompt) {
  const modeInfo = MODES.find((m) => m.id === mode);
  const system = `${CLARIFY_SYSTEM_PROMPT}\n\nThe user's prompt mode is: ${modeInfo?.label || mode}. Tailor questions to this domain.`;

  const raw = await ollamaChat(model, [
    { role: "system", content: system },
    { role: "user", content: `I need a prompt for: ${prompt}` },
  ]);

  const cleaned = raw.replace(/```json\s*/gi, "").replace(/```/g, "").trim();
  try {
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed) && parsed.length >= 2) {
      return parsed.slice(0, 5);
    }
    // Try extracting array from text
    const arrMatch = cleaned.match(/\[[\s\S]*\]/);
    if (arrMatch) {
      const arr = JSON.parse(arrMatch[0]);
      if (Array.isArray(arr) && arr.length >= 2) return arr.slice(0, 5);
    }
  } catch { /* fall through */ }

  // Fallback questions if parsing fails
  return [
    `What style or aesthetic are you aiming for?`,
    `What is the main subject or focus?`,
    `What environment or setting should it be in?`,
    `What mood or atmosphere do you want to convey?`,
    `Any specific technical requirements or constraints?`,
  ];
}

const ENHANCE_WITH_ANSWERS_SYSTEM = `You are an expert prompt engineer. The user provided a rough idea and then answered clarifying questions.
Use the ORIGINAL request AND the answers to craft a production-quality prompt.
Respond ONLY with valid JSON matching the mode-specific format requested below.`;

export async function enhanceWithAnswers({ model, mode, originalPrompt, qaPairs, targetPlatform, extraInstructions = "", onToken }) {
  if (!mode) throw new Error("Pick a prompt mode first");

  let system = `${ENHANCE_WITH_ANSWERS_SYSTEM}\n${META_PROMPTS[mode] || META_PROMPTS.chat}\n${PLATFORM_HINT}`;

  if (targetPlatform) {
    const guide = getPlatformGuide(targetPlatform);
    system += `\n\nIMPORTANT: Tailor this prompt for **${targetPlatform}**.\n${guide}`;
  }

  const qaText = qaPairs.map(({ question, answer }) => `Q: ${question}\nA: ${answer}`).join("\n\n");
  let userMsg = `Original request: ${originalPrompt}\n\nClarifying Q&A:\n${qaText}`;
  if (extraInstructions) userMsg += `\n\nAdditional requirements — integrate these thoroughly:\n${extraInstructions}`;

  const options = { ...MODE_OPTIONS[mode] };

  const raw = await ollamaChat(model, [
    { role: "system", content: system },
    { role: "user", content: userMsg },
  ], onToken || null, options);

  return parseEnhanced(raw, raw, mode, targetPlatform);
}

const VARIANT_TEMPERATURES = [0.4, 0.7, 1.0];

export async function generatePromptVariants({
  model,
  mode,
  rawPrompt,
  conversation,
  fileContext,
  targetPlatform = null,
  extraInstructions = "",
  count = 3,
} = {}) {
  if (!mode) throw new Error("Pick a prompt mode first (/image, /code, etc.)");

  let system = `You are an expert prompt engineer. Your output quality directly determines the quality of the AI's response. Always be maximally verbose, specific, and comprehensive — never short or generic.\n\n${META_PROMPTS[mode] || META_PROMPTS.chat}\n${PLATFORM_HINT}`;

  if (targetPlatform) {
    const guide = getPlatformGuide(targetPlatform);
    system += `\n\nIMPORTANT: Tailor this prompt specifically for **${targetPlatform}**.\n${guide}`;
  }

  let userMsg;
  if (conversation?.length) {
    const convText = conversation.map((m) => `${m.role.toUpperCase()}: ${m.content}`).join("\n");
    userMsg = `${CONVERSATION_PREFIX}\n\n--- Conversation ---\n${convText}`;
  } else {
    userMsg = rawPrompt;
  }

  if (fileContext) userMsg += `\n\nContext:\n${fileContext}`;
  if (extraInstructions) userMsg += `\n\nAdditional requirements — integrate these thoroughly:\n${extraInstructions}`;

  const temps = VARIANT_TEMPERATURES.slice(0, count);
  const baseOptions = { ...MODE_OPTIONS[mode] };
  if (extraInstructions) baseOptions.num_predict = Math.max(baseOptions.num_predict || 2048, 3072);

  const calls = temps.map((temperature) => {
    const options = { ...baseOptions, temperature };
    return ollamaChat(model, [
      { role: "system", content: system },
      { role: "user", content: userMsg },
    ], null, options).then((raw) => ({
      temperature,
      content: parseEnhanced(raw, raw, mode, targetPlatform),
      raw,
    }));
  });

  return Promise.all(calls);
}

const REFUSAL_PATTERNS = [
  /as an (ai|language model)/i,
  /i (don't|do not|can't|cannot) (have|access|provide)/i,
  /i'm (just |only )?an (ai|language model)/i,
  /i cannot (generate|create|write|produce)/i,
  /i apologize/i,
  /i'm sorry/i,
  /it is not possible/i,
];

function isRefusal(text) {
  return REFUSAL_PATTERNS.some((p) => p.test(text));
}

export async function generatePrdStream(description, model, onToken, conversation = []) {
  const m = model || pickDefaultModel([]);

  function buildMessages(override = null) {
    const msgs = [
      { role: "system", content: PRD_SYSTEM_PROMPT },
    ];
    if (conversation.length > 0) {
      msgs.push({
        role: "system",
        content: `Below is the conversation so far — use it as context for understanding what the user wants the PRD to cover. Do NOT generate a PRD based on the conversation alone; use the user's final instruction as the primary directive.`,
      });
      for (const msg of conversation) {
        msgs.push({ role: msg.role, content: msg.content });
      }
    }
    msgs.push({
      role: "user",
      content: override || (description
        ? `Generate a full Product Requirements Document for: ${description}`
        : `Based on our conversation above, generate a full Product Requirements Document for the product or feature we discussed.`),
    });
    return msgs;
  }

  const prdOptions = { num_predict: 4096, temperature: 0.6 };

  let fullContent = await ollamaChat(m, buildMessages(), onToken, prdOptions);

  if (isRefusal(fullContent)) {
    fullContent = await ollamaChat(m, buildMessages(
      `STOP. Do NOT give disclaimers or meta-commentary. You are a product manager. Write the FULL Product Requirements Document now, directly, with no introductory text or apologies. Use the exact section structure provided.\n\nDocument to write: ${description || "the product discussed in conversation above"}`
    ), null, { ...prdOptions, temperature: 0.7 });
    if (onToken) onToken(fullContent);
  }

  return fullContent;
}
