# 🧠 PromptForge — Local AI Prompt Enhancer
### Master Build Specification & Developer Prompt

---

## 🎯 PROJECT OVERVIEW

Build a **fully local, offline-capable Prompt Enhancement Studio** called **PromptForge** — a web UI application that connects to locally running Ollama models and helps users craft, refine, and version production-quality prompts for every AI use case: coding assistants, image generation, video generation, project planning, document analysis, creative writing, and more.

The core problem: Users know *what they want* but can't articulate it in a way that gets the AI output they envision. PromptForge bridges that gap by understanding intent, extracting context from files, and rewriting prompts using specialized sub-prompts tuned per output type.

---

## 🏗️ TECH STACK

| Layer | Technology |
|---|---|
| **Frontend** | React + Vite (or Next.js), TailwindCSS |
| **Backend** | FastAPI (Python) or Express.js (Node) |
| **LLM Runtime** | Ollama (local REST API at `http://localhost:11434`) |
| **PDF Parsing** | PyMuPDF (`fitz`) or `pdfplumber` |
| **Image Understanding** | Ollama vision model (e.g. `llava`, `gemma4`, `moondream`) |
| **File Storage** | Local filesystem + SQLite (for prompt history/library) |
| **Vector Search (optional)** | ChromaDB or FAISS for RAG over prompt library |

---

## 📦 REQUIRED OLLAMA MODELS TO INSTALL

Run these before starting the app:

```bash
# Primary reasoning + prompt enhancement (choose based on your VRAM)
ollama pull qwen3:8b            # 8GB VRAM — excellent instruction following

# Coding-specific enhancement
ollama pull qwen3-coder:8b      # Specialized for code prompt rewriting
ollama pull devstral-small-2    # Agentic coding, great for project prompts

# Vision model (for image parsing and image-to-prompt)
ollama pull gemma4:e4b          # Lightweight multimodal (image understanding)
ollama pull llava:13b           # Alternative vision model

# Hermes (you mentioned you can install this — HIGHLY recommended)
ollama pull hermes3:8b          # Excellent at structured output & prompt chains

# Embedding model (for prompt library search)
ollama pull nomic-embed-text    # 274MB — fast semantic search over saved prompts
```

**Recommended primary model:** `hermes3:8b` or `qwen3:30b` — both excel at instruction following, chain-of-thought, and structured JSON output which is critical for prompt rewriting.

---

## 💡 INSPIRATION — SIMILAR PRODUCTS TO STUDY

| Tool | What to Steal | URL |
|---|---|---|
| **Open WebUI** | Prompt versioning, library, skills system with `/` trigger | open-webui.com |
| **LamEmil/ai-prompt-enhancer** | Preset save/load, style-matching from examples, dark UI | github.com/LamEmil/ai-prompt-enhancer |
| **PromptEnhancer (Hunyuan)** | Intent preservation across rewriting, dual-mode T2I/Img2Img | github.com/Hunyuan-PromptEnhancer |
| **Agenta** | Side-by-side LLM comparisons, version control | agenta.ai |
| **PromptLayer** | Version tracking, analytics, team sharing | promptlayer.com |
| **Promptfoo** | Batch evaluation, A/B testing prompts | promptfoo.dev |
| **ComfyUI + Ollama nodes** | Image prompt enhancement pipeline | comfy.icu |
| **Apatero's guide** | Expand "woman in garden" → full cinematic spec | apatero.com |

---

## 🗂️ CORE FEATURES — FULL SPECIFICATION

### 1. 🎨 PROMPT MODE SELECTOR
A large, prominent mode switcher at the top. Each mode uses a different **enhancement system prompt** tuned for that domain:

| Mode | What the enhancer does |
|---|---|
| **🖼️ Image Generation** | Adds lighting, style, composition, color grading, camera specs, negative prompt |
| **🎬 Video Generation** | Adds motion direction, camera movement, duration, scene transitions, mood |
| **💻 Coding** | Adds language, framework, constraints, edge cases, expected input/output, test cases |
| **📋 Project / PRD** | Structures into goals, stakeholders, tech stack, milestones, acceptance criteria |
| **✍️ Creative Writing** | Adds POV, tense, tone, pacing, sensory details, conflict arc |
| **🤖 AI Agent / System Prompt** | Adds persona, constraints, output format, memory, tool access, edge cases |
| **🔍 Research / Analysis** | Adds scope, methodology, output format, depth level, citation style |
| **🗣️ Chat / Conversational** | Refines for clarity, adds context, specifies response style |

---

### 2. 📝 THE ENHANCEMENT ENGINE

**Input Panel (left/top):**
- Large textarea: "Describe what you want in plain English"
- Intent probe: a small optional section asking 3 quick questions (What's the goal? Who's the audience? What should it NOT do?)
- Context tags: attach keywords, style references, constraints

**Enhancement Button** → sends to Ollama with mode-specific meta-prompt

**Output Panel (right/bottom):**
- Enhanced prompt (copyable, editable)
- Annotated breakdown: highlight which parts were added and why (hover to see reasoning)
- "Enhance Again" with different temperature/style
- **Comparison View**: show original vs enhanced side-by-side
- Quality score (estimated) with explanation

**Meta-prompt per mode example (Image Generation):**
```
You are an expert AI image prompt engineer. The user gave you a vague concept.
Your job: rewrite it as a detailed, production-quality image generation prompt.
Always include: subject description, environment/setting, lighting type, camera/lens style,
art style or artist reference, color palette, mood/atmosphere, technical quality markers
(e.g. "8K, sharp focus, photorealistic").
Also generate: a negative prompt (what to avoid).
Output JSON: { "positive_prompt": "...", "negative_prompt": "...", "notes": "..." }
```

---

### 3. 📁 FILE CONTEXT PARSER (Upload & Extract)

Users can upload files to give the enhancer *context*. The tool reads the file and injects relevant content into the prompt enhancement context.

**Supported formats:**

| Format | Parser | What's Extracted |
|---|---|---|
| **PDF** | PyMuPDF / pdfplumber | Full text, tables, page summaries |
| **Image** (.jpg/.png/.webp) | Ollama vision model | Description of image content, style, mood |
| **DOCX / TXT / MD** | python-docx / plain text | Full content |
| **Code files** (.py/.js/.ts etc.) | Raw text | Structure, function signatures, purpose |
| **CSV / JSON** | pandas / json | Schema, sample rows, data summary |

**UI flow:**
1. Drag & drop or click to upload
2. File is parsed → shows extracted summary in a collapsible panel
3. "Use as context" toggle → injects summary into the prompt enhancement call
4. For images: shows a mini-preview + "Describe this image" → sends to vision model

---

### 4. 📚 PROMPT LIBRARY

A searchable, categorized vault of all prompts:

- **Auto-save** every enhanced prompt with metadata: mode, model used, date, input, output
- **Manual save** with custom name, tags, notes
- **Semantic search** via `nomic-embed-text` embeddings + ChromaDB
- **Keyword search** fallback
- **Folders / Collections**: "My Image Prompts", "Work PRDs", "Coding Templates"
- **Version history**: each prompt shows v1 → v2 → v3 with diff view
- **Export**: copy, download as .txt, .json, or .md
- **Import**: paste a prompt library JSON to bulk-import

---

### 5. 🔁 PROMPT CHAINING / MULTI-STEP

For complex use cases, allow chaining:

- Step 1: Rough idea → **Clarify Intent** (Ollama extracts key goals)
- Step 2: Clarified goals → **Domain-specific Enhancement** (full prompt)
- Step 3: Enhanced prompt → **Critique & Refine** (Ollama self-critiques, suggests 3 alternatives)
- Step 4: Final prompt → **Format for Target** (add Midjourney `/imagine`, Stable Diffusion prefix, ChatGPT system prompt wrapper, etc.)

---

### 6. 🧪 A/B PROMPT TESTER

- Enter one prompt → **auto-generate 3 variations** at different temperatures / phrasing styles
- View them side-by-side
- Rate each (thumbs up/down) → saved ratings train a local preference model over time
- "What changed": diff highlight between variations

---

### 7. 🤖 MODEL SELECTOR & MANAGEMENT

- Dropdown showing all locally available Ollama models (fetched from `GET /api/tags`)
- Per-mode recommended model badge
- Temperature, top_p, context window sliders
- Streaming output support (show tokens as they generate)
- Model benchmark panel: run a quick test prompt and compare response quality across models

---

### 8. 🎛️ STYLE PRESETS & TEMPLATES

- Pre-built style presets per mode:
  - **Image**: Cinematic, Anime, Photorealistic, Concept Art, Minimalist
  - **Code**: Clean & Documented, Test-Driven, Performance-Focused, Beginner-Friendly
  - **Video**: Cinematic Drone Shot, Close-Up Character, Fast Cut Action, Documentary
- User-defined presets: save any set of enhancement instructions as a named preset
- "Style from Example": paste a prompt you liked → Ollama extracts its style DNA → applies to new prompts

---

### 9. 📊 PROMPT ANALYTICS DASHBOARD

- Most-used modes, models, tags
- Prompt length distribution (input vs output)
- Enhancement ratio: how much the tool expanded your prompts
- Timeline of prompt activity
- "Prompt quality improvement" tracking over weeks

---

### 10. ⌨️ KEYBOARD SHORTCUTS & POWER USER FEATURES

- `Ctrl+Enter` → Enhance now
- `Ctrl+S` → Save to library
- `Ctrl+Shift+C` → Copy enhanced prompt
- `/` commands: type `/image`, `/code`, `/video` to switch mode instantly
- Quick-launch mode: a floating mini-widget that can be summoned with a hotkey for rapid enhancement without opening the full UI

---

## 🖥️ UI/UX DESIGN DIRECTION

**Aesthetic:** Dark terminal-meets-creative-studio. Think VS Code × Figma × Linear.

- **Colors:** Near-black background (#0e0e10), accent in electric violet or amber
- **Typography:** `JetBrains Mono` for inputs/code, `Satoshi` or `Cabinet Grotesk` for UI
- **Layout:** 3-panel: Sidebar (library/modes) | Main workspace | Context panel (file uploads, settings)
- **Motion:** Subtle token streaming animation, smooth panel transitions, pulse animation on "enhancing"
- **Icons:** Lucide or Phosphor icon set
- **Responsiveness:** Desktop-first but works on tablet

---

## 📂 PROJECT STRUCTURE

```
promptforge/
├── backend/
│   ├── main.py                  # FastAPI app entrypoint
│   ├── routers/
│   │   ├── enhance.py           # /enhance endpoint
│   │   ├── library.py           # CRUD for prompt library
│   │   ├── files.py             # File upload + parsing
│   │   └── models.py            # Ollama model management
│   ├── services/
│   │   ├── ollama_client.py     # Wrapper for Ollama API
│   │   ├── pdf_parser.py        # PyMuPDF + pdfplumber
│   │   ├── image_parser.py      # Vision model integration
│   │   ├── embeddings.py        # nomic-embed-text + ChromaDB
│   │   └── meta_prompts.py      # All mode-specific system prompts
│   ├── models/
│   │   └── database.py          # SQLite schema (SQLModel or SQLAlchemy)
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── EnhancerWorkspace.jsx
│   │   │   ├── ModeSelector.jsx
│   │   │   ├── FileUploader.jsx
│   │   │   ├── PromptLibrary.jsx
│   │   │   ├── ModelSelector.jsx
│   │   │   ├── ComparisonView.jsx
│   │   │   └── AnalyticsDashboard.jsx
│   │   ├── hooks/
│   │   │   ├── useOllama.js
│   │   │   └── usePromptLibrary.js
│   │   └── App.jsx
│   ├── package.json
│   └── vite.config.js
├── docker-compose.yml           # Optional: containerize everything
└── README.md
```

---

## 🔌 KEY API ENDPOINTS

```
POST /enhance
  body: { raw_prompt, mode, model, context_files[], style_preset, options }
  returns: { enhanced_prompt, negative_prompt, breakdown, tokens_used }

POST /upload
  body: multipart file
  returns: { file_id, extracted_text, summary, type }

POST /library/save
  body: { prompt_data, tags, name, mode }

GET  /library/search?q=...&mode=...&tags=...
GET  /models          → list available Ollama models
POST /embed           → generate embeddings for search
POST /compare         → run A/B enhancement and return 3 variants
```

---

## 🔧 INSTALLATION INSTRUCTIONS (to include in README)

```bash
# 1. Clone and set up
git clone ... && cd promptforge

# 2. Install Ollama models
ollama pull hermes3:8b
ollama pull nomic-embed-text
ollama pull gemma4:e4b   # for image parsing

# 3. Backend setup
cd backend
pip install fastapi uvicorn pymupdf pdfplumber python-docx \
            chromadb sqlmodel pillow httpx python-multipart
uvicorn main:app --reload --port 8000

# 4. Frontend setup
cd frontend
npm install && npm run dev

# 5. Open http://localhost:5173
```

---

## 🧩 OPTIONAL POWER-UPS (Phase 2)

| Feature | How to Implement |
|---|---|
| **Clipboard watcher** | Python `pyperclip` + background thread; auto-enhance anything copied |
| **Browser extension** | Inject "Enhance with PromptForge" button into ChatGPT/Claude/Midjourney |
| **ComfyUI integration** | Save enhanced prompts directly to ComfyUI workflow JSON nodes |
| **MCP server** | Expose PromptForge as an MCP tool so Claude Desktop can call it |
| **Voice input** | Whisper.cpp via Ollama for speech-to-rough-prompt |
| **Prompt marketplace** | Import community prompt templates from a local JSON registry |
| **Auto-negative prompts** | For image modes, auto-generate negative prompts based on positive |
| **Batch enhancement** | Upload a CSV of prompts, enhance all at once, export results |

---

## 📝 EXAMPLE ENHANCEMENT FLOWS

### Image Generation
**Input:** `a girl standing in a garden`
**Output:** `A young woman with flowing auburn hair stands in a sun-drenched English cottage garden at golden hour. She wears a white linen dress with soft bokeh roses and lavender in the foreground. Cinematic lighting, shallow depth of field, 50mm lens, photorealistic, 8K UHD, film grain. Shot by Annie Leibovitz.`
**Negative:** `cartoon, anime, blur, watermark, lowres, flat lighting, oversaturated`

### Coding Prompt
**Input:** `make a login form in react`
**Output:** `Create a production-ready React login form component using TypeScript and React Hook Form. Requirements: email + password fields with Zod validation, accessible labels and error messages (WCAG 2.1 AA), show/hide password toggle, loading state on submit, JWT storage in httpOnly cookie (no localStorage), CSRF token header support. Include unit tests with React Testing Library. Use Tailwind for styling. Handle: network errors, rate limiting (429), expired token redirect.`

---

## ⚡ PERFORMANCE TIPS

- Use **streaming** (`stream: true` in Ollama API) so users see tokens in real time — perceived latency drops dramatically
- Cache model responses for identical inputs using a hash key in SQLite
- Run `nomic-embed-text` once on app startup for warm embedding
- Use `q4_K_M` quantized versions of larger models to fit in VRAM
- Pre-load the primary model with a dummy warmup call on startup

---

## 🔐 PRIVACY NOTES (Feature to highlight in UI)

- Everything runs 100% locally — no prompts, files, or outputs leave the machine
- No telemetry, no accounts, no API keys required
- Files are processed in memory; optionally auto-deleted after session
- Prompt library stored in local SQLite — user owns all data

---

---

## 💻 FRONTEND — COMPLETE REACT SOURCE CODE

UI design language: Claude / ChatGPT / Perplexity style — clean sidebar, chat workspace, bottom input bar with file attachment, mode pills. Built with React + Vite + TailwindCSS.

---

### `frontend/src/App.jsx`

```jsx
import { useState, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import ChatArea from "./components/ChatArea";
import InputBar from "./components/InputBar";

export default function App() {
  const [mode, setMode] = useState("image");
  const [model, setModel] = useState("hermes3:8b");
  const [models, setModels] = useState([]);
  const [messages, setMessages] = useState([]);
  const [files, setFiles] = useState([]);
  const [sessions, setSessions] = useState([
    { id: 1, title: "Cyberpunk street scene render" },
    { id: 2, title: "React auth form with JWT" },
    { id: 3, title: "Product roadmap Q3 2025" },
  ]);

  useEffect(() => {
    fetch("http://localhost:11434/api/tags")
      .then((r) => r.json())
      .then((d) => setModels(d.models?.map((m) => m.name) || []))
      .catch(() => setModels(["hermes3:8b", "qwen3:8b", "gemma4:e4b"]));
  }, []);

  const newSession = () => {
    setMessages([]);
    setFiles([]);
  };

  return (
    <div className="flex h-screen bg-neutral-950 text-neutral-100 overflow-hidden">
      <Sidebar
        mode={mode}
        setMode={setMode}
        sessions={sessions}
        onNew={newSession}
      />
      <div className="flex flex-col flex-1 min-w-0">
        <Topbar
          mode={mode}
          model={model}
          models={models}
          setModel={setModel}
        />
        <ChatArea messages={messages} mode={mode} />
        <InputBar
          mode={mode}
          setMode={setMode}
          model={model}
          messages={messages}
          setMessages={setMessages}
          files={files}
          setFiles={setFiles}
        />
      </div>
    </div>
  );
}
```

---

### `frontend/src/constants/modes.js`

```js
export const MODES = [
  { id: "image",    label: "Image gen",     icon: "🖼️",  color: "#7F77DD", pill: "Image" },
  { id: "video",    label: "Video gen",     icon: "🎬",  color: "#1D9E75", pill: "Video" },
  { id: "code",     label: "Coding",        icon: "💻",  color: "#378ADD", pill: "Code" },
  { id: "project",  label: "Project / PRD", icon: "📋",  color: "#D85A30", pill: "Project" },
  { id: "agent",    label: "AI agent",      icon: "🤖",  color: "#D4537E", pill: "Agent" },
  { id: "creative", label: "Creative",      icon: "✍️",  color: "#BA7517", pill: "Creative" },
  { id: "research", label: "Research",      icon: "🔍",  color: "#888780", pill: "Research" },
  { id: "chat",     label: "Chat prompt",   icon: "🗣️",  color: "#5DCAA5", pill: "Chat" },
];

export const META_PROMPTS = {
  image: `You are an expert AI image prompt engineer.
Rewrite the user's vague concept into a detailed, production-quality image generation prompt.
Always include: subject, environment/setting, lighting type, camera/lens style, art style or artist reference, color palette, mood, quality markers (8K, sharp focus, photorealistic).
Also generate a negative_prompt listing what to avoid.
Respond ONLY with valid JSON (no markdown):
{"positive_prompt":"...","negative_prompt":"...","added_elements":["lighting","lens spec","style","quality markers"],"notes":"..."}`,

  video: `You are an expert AI video prompt engineer for tools like Sora, Runway, and Kling.
Rewrite the user's concept into a detailed video generation prompt.
Include: camera movement, shot type, subject action, environment, lighting, duration, frame rate, mood, style reference.
Respond ONLY with valid JSON:
{"prompt":"...","negative_prompt":"...","added_elements":["camera movement","duration","mood","style"],"notes":"..."}`,

  code: `You are a senior software engineer and prompt engineer.
Rewrite the user's vague coding request into a precise, production-ready coding prompt.
Include: language and framework, architecture pattern, validation/error handling, accessibility/security requirements, test coverage expectation, edge cases, output format.
Respond ONLY with valid JSON:
{"prompt":"...","added_elements":["types","validation","security","tests","edge cases"],"notes":"..."}`,

  project: `You are a principal product manager.
Transform the user's rough idea into a structured PRD prompt covering: goal, target users, core features (MoSCoW), tech stack suggestion, success metrics, timeline estimate, out-of-scope items.
Respond ONLY with valid JSON:
{"prompt":"...","added_elements":["goal","users","features","metrics","timeline"],"notes":"..."}`,

  agent: `You are an expert AI systems designer.
Rewrite the user's concept into a complete AI agent system prompt.
Include: persona/role, capabilities, constraints/guardrails, output format requirements, memory/context handling, tool access, example interactions, failure modes.
Respond ONLY with valid JSON:
{"prompt":"...","added_elements":["persona","constraints","output format","tools"],"notes":"..."}`,

  creative: `You are a professional creative writing coach.
Enhance the user's creative writing prompt with: POV, tense, tone, pacing, sensory details, conflict arc, setting details, character depth cues.
Respond ONLY with valid JSON:
{"prompt":"...","added_elements":["POV","tone","sensory details","conflict"],"notes":"..."}`,

  research: `You are an expert research analyst.
Rewrite the user's query into a structured research prompt including: scope boundaries, methodology, output format, depth level, citation style, key sub-questions to answer.
Respond ONLY with valid JSON:
{"prompt":"...","added_elements":["scope","methodology","output format","sub-questions"],"notes":"..."}`,

  chat: `You are a prompt clarity specialist.
Rewrite the user's conversational prompt to be clearer, more specific, and more likely to get the exact answer they need.
Add: context, desired response format, tone, length guidance, what NOT to include.
Respond ONLY with valid JSON:
{"prompt":"...","added_elements":["context","format","tone","constraints"],"notes":"..."}`,
};
```

---

### `frontend/src/components/Sidebar.jsx`

```jsx
import { MODES } from "../constants/modes";

export default function Sidebar({ mode, setMode, sessions, onNew }) {
  return (
    <aside className="w-60 flex-shrink-0 bg-neutral-900 border-r border-neutral-800 flex flex-col">
      {/* Logo */}
      <div className="p-3 border-b border-neutral-800">
        <div className="flex items-center gap-2 px-2 py-1.5">
          <div className="w-7 h-7 bg-white rounded-md flex items-center justify-center text-black text-sm font-bold">P</div>
          <span className="text-sm font-medium text-neutral-100">PromptForge</span>
        </div>
        <button
          onClick={onNew}
          className="mt-2 w-full flex items-center gap-2 px-3 py-1.5 rounded-md text-xs text-neutral-400 border border-neutral-800 hover:bg-neutral-800 hover:text-neutral-200 transition-colors"
        >
          + New session
        </button>
      </div>

      {/* Modes */}
      <div className="px-3 pt-3 pb-1 text-[10px] font-medium text-neutral-500 uppercase tracking-widest">Modes</div>
      <nav className="px-2 space-y-0.5">
        {MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => setMode(m.id)}
            className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-xs transition-colors text-left ${
              mode === m.id
                ? "bg-neutral-800 text-neutral-100 font-medium"
                : "text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200"
            }`}
          >
            <span>{m.icon}</span>
            <span className="flex-1">{m.label}</span>
            <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: m.color }} />
          </button>
        ))}
      </nav>

      {/* History */}
      <div className="px-3 pt-4 pb-1 text-[10px] font-medium text-neutral-500 uppercase tracking-widest">History</div>
      <div className="flex-1 overflow-y-auto px-2 space-y-0.5">
        {sessions.map((s) => (
          <div
            key={s.id}
            className="px-2 py-1.5 rounded-md text-xs text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200 cursor-pointer truncate transition-colors"
          >
            {s.title}
          </div>
        ))}
      </div>

      {/* User */}
      <div className="p-3 border-t border-neutral-800">
        <div className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-neutral-800 cursor-pointer">
          <div className="w-7 h-7 rounded-full bg-violet-600 flex items-center justify-center text-xs font-medium text-white flex-shrink-0">AR</div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium text-neutral-200 truncate">Aryan R.</div>
            <div className="text-[10px] text-neutral-500">Local · Ollama</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
```

---

### `frontend/src/components/Topbar.jsx`

```jsx
import { useState } from "react";
import { MODES } from "../constants/modes";

export default function Topbar({ mode, model, models, setModel }) {
  const [showModels, setShowModels] = useState(false);
  const current = MODES.find((m) => m.id === mode);

  return (
    <header className="h-13 flex-shrink-0 flex items-center gap-3 px-4 border-b border-neutral-800 bg-neutral-950">
      <span className="flex-1 text-sm font-medium text-neutral-200">
        {current?.label || mode}
      </span>

      {/* Model picker */}
      <div className="relative">
        <button
          onClick={() => setShowModels(!showModels)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs text-neutral-400 border border-neutral-800 bg-neutral-900 hover:bg-neutral-800 transition-colors"
        >
          <span className="text-neutral-500">⚙</span> {model}
          <span className="text-neutral-600 text-[10px]">▾</span>
        </button>
        {showModels && (
          <div className="absolute right-0 top-9 z-50 w-52 bg-neutral-900 border border-neutral-800 rounded-lg shadow-xl overflow-hidden">
            {models.map((m) => (
              <button
                key={m}
                onClick={() => { setModel(m); setShowModels(false); }}
                className={`w-full text-left px-3 py-2 text-xs transition-colors ${
                  m === model
                    ? "bg-neutral-800 text-neutral-100"
                    : "text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        )}
      </div>

      <button className="px-2.5 py-1.5 rounded-md text-xs text-neutral-400 border border-neutral-800 hover:bg-neutral-800 hover:text-neutral-200 transition-colors">
        History
      </button>
      <button className="px-2.5 py-1.5 rounded-md text-xs text-neutral-400 border border-neutral-800 hover:bg-neutral-800 hover:text-neutral-200 transition-colors">
        Library
      </button>
      <button className="px-2.5 py-1.5 rounded-md text-xs text-neutral-400 border border-neutral-800 hover:bg-neutral-800 hover:text-neutral-200 transition-colors">
        ⚙
      </button>
    </header>
  );
}
```

---

### `frontend/src/components/ChatArea.jsx`

```jsx
import { useEffect, useRef } from "react";
import { MODES } from "../constants/modes";

function EmptyState({ mode }) {
  const current = MODES.find((m) => m.id === mode);
  const suggestions = [
    { label: "Image example", raw: "a girl standing in a garden", mode: "image" },
    { label: "Code example", raw: "make a login form in react", mode: "code" },
    { label: "Video example", raw: "slow ocean waves at dusk", mode: "video" },
    { label: "PRD example", raw: "task manager app for developers", mode: "project" },
  ];
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-4 p-8">
      <div className="w-12 h-12 rounded-xl bg-neutral-900 border border-neutral-800 flex items-center justify-center text-2xl">
        {current?.icon || "✨"}
      </div>
      <div className="text-center">
        <h2 className="text-base font-medium text-neutral-200 mb-1">Enhance your prompt</h2>
        <p className="text-sm text-neutral-500 max-w-sm leading-relaxed">
          Describe what you want in plain language. PromptForge rewrites it into a precise prompt for {current?.label || mode}.
        </p>
      </div>
      <div className="flex flex-wrap gap-2 justify-center mt-1">
        {suggestions.map((s) => (
          <button
            key={s.label}
            className="px-3 py-1.5 rounded-full text-xs text-neutral-400 border border-neutral-800 bg-neutral-900 hover:bg-neutral-800 hover:text-neutral-200 transition-colors"
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function UserMessage({ content }) {
  return (
    <div className="flex justify-end gap-2.5">
      <div className="max-w-[78%] px-3.5 py-2.5 rounded-2xl rounded-br-sm bg-neutral-800 border border-neutral-700 text-sm text-neutral-100 leading-relaxed">
        {content}
      </div>
      <div className="w-7 h-7 rounded-full bg-violet-600 flex items-center justify-center text-xs font-medium text-white flex-shrink-0 mt-1">AR</div>
    </div>
  );
}

function AssistantMessage({ content, enhanced }) {
  const copyToClipboard = (text) => navigator.clipboard?.writeText(text);

  return (
    <div className="flex gap-2.5">
      <div className="w-7 h-7 rounded-full bg-white flex items-center justify-center text-xs font-bold text-black flex-shrink-0 mt-1">P</div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-neutral-300 leading-relaxed mb-3">{content}</p>

        {enhanced && (
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4">
            <div className="text-[10px] font-medium text-neutral-500 uppercase tracking-widest mb-2 flex items-center gap-1.5">
              ✦ Enhanced prompt
            </div>
            <p className="text-sm text-neutral-200 leading-relaxed whitespace-pre-wrap">{enhanced.prompt}</p>

            {enhanced.negative_prompt && (
              <div className="mt-3 pt-3 border-t border-neutral-800">
                <div className="text-[10px] font-medium text-neutral-500 uppercase tracking-widest mb-1.5">Negative prompt</div>
                <p className="text-xs text-neutral-400 leading-relaxed">{enhanced.negative_prompt}</p>
              </div>
            )}

            {enhanced.added_elements?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {enhanced.added_elements.map((el) => (
                  <span key={el} className="px-2 py-0.5 rounded-md text-[11px] bg-emerald-950 text-emerald-400 border border-emerald-900">
                    + {el}
                  </span>
                ))}
              </div>
            )}

            {enhanced.notes && (
              <p className="mt-3 text-xs text-neutral-500 italic">{enhanced.notes}</p>
            )}

            <div className="flex gap-1.5 mt-3 pt-3 border-t border-neutral-800">
              {[
                { label: "Copy", action: () => copyToClipboard(enhanced.prompt) },
                { label: "Vary ×3" },
                { label: "Save" },
                { label: "A/B test" },
              ].map(({ label, action }) => (
                <button
                  key={label}
                  onClick={action}
                  className="px-2.5 py-1 rounded-md text-[11px] text-neutral-400 border border-neutral-800 hover:bg-neutral-800 hover:text-neutral-200 transition-colors"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ThinkingMessage() {
  return (
    <div className="flex gap-2.5">
      <div className="w-7 h-7 rounded-full bg-white flex items-center justify-center text-xs font-bold text-black flex-shrink-0 mt-1">P</div>
      <div className="flex items-center gap-1.5 py-2">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="w-1.5 h-1.5 rounded-full bg-neutral-500 animate-bounce"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    </div>
  );
}

export default function ChatArea({ messages, mode }) {
  const bottomRef = useRef(null);
  useEffect(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), [messages]);

  return (
    <main className="flex-1 overflow-y-auto">
      {messages.length === 0 ? (
        <EmptyState mode={mode} />
      ) : (
        <div className="max-w-3xl mx-auto px-6 py-6 space-y-6">
          {messages.map((msg, i) =>
            msg.role === "user" ? (
              <UserMessage key={i} content={msg.content} />
            ) : msg.role === "thinking" ? (
              <ThinkingMessage key={i} />
            ) : (
              <AssistantMessage key={i} content={msg.content} enhanced={msg.enhanced} />
            )
          )}
          <div ref={bottomRef} />
        </div>
      )}
    </main>
  );
}
```

---

### `frontend/src/components/InputBar.jsx`

```jsx
import { useState, useRef } from "react";
import { MODES, META_PROMPTS } from "../constants/modes";

const FILE_ICONS = { pdf: "📄", png: "🖼️", jpg: "🖼️", jpeg: "🖼️", py: "🐍", js: "📜", ts: "📘", json: "🗂️", csv: "📊", md: "📝" };

export default function InputBar({ mode, setMode, model, messages, setMessages, files, setFiles }) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const fileRef = useRef(null);

  const handleFiles = (e) => {
    const newFiles = Array.from(e.target.files || []);
    setFiles((prev) => [...prev, ...newFiles]);
    e.target.value = "";
  };

  const removeFile = (i) => setFiles((prev) => prev.filter((_, idx) => idx !== i));

  const parseOllamaResponse = (raw, modeId) => {
    try {
      const cleaned = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(cleaned);
      return {
        prompt: parsed.positive_prompt || parsed.prompt || raw,
        negative_prompt: parsed.negative_prompt || null,
        added_elements: parsed.added_elements || [],
        notes: parsed.notes || null,
      };
    } catch {
      return { prompt: raw, added_elements: [], notes: null };
    }
  };

  const enhance = async () => {
    if (!text.trim() || loading) return;
    const userText = text.trim();
    setText("");

    setMessages((prev) => [...prev, { role: "user", content: userText }, { role: "thinking" }]);
    setLoading(true);

    try {
      const systemPrompt = META_PROMPTS[mode] || META_PROMPTS.chat;

      // Build context from uploaded files (text files only for now)
      let fileContext = "";
      for (const file of files) {
        if (file.type.startsWith("text/") || file.name.endsWith(".md")) {
          const txt = await file.text();
          fileContext += `\n\nFile "${file.name}":\n${txt.slice(0, 2000)}`;
        }
      }

      const userMessage = fileContext
        ? `${userText}\n\nAttached context:${fileContext}`
        : userText;

      const res = await fetch("http://localhost:11434/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          stream: false,
          messages: [
            { role: "system", content: systemPrompt },
            ...messages.filter((m) => m.role !== "thinking").map((m) => ({
              role: m.role,
              content: m.role === "assistant" ? (m.enhanced?.prompt || m.content) : m.content,
            })),
            { role: "user", content: userMessage },
          ],
        }),
      });

      const data = await res.json();
      const raw = data.message?.content || "";
      const enhanced = parseOllamaResponse(raw, mode);

      setMessages((prev) => [
        ...prev.filter((m) => m.role !== "thinking"),
        {
          role: "assistant",
          content: `Here's your enhanced ${MODES.find((m) => m.id === mode)?.label?.toLowerCase()} prompt:`,
          enhanced,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev.filter((m) => m.role !== "thinking"),
        { role: "assistant", content: `Error: ${err.message}. Make sure Ollama is running at http://localhost:11434.` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); enhance(); }
    if (e.key === "/" && text === "") {
      e.preventDefault();
      setText("/");
    }
  };

  // Slash-command mode switching
  const handleChange = (e) => {
    const val = e.target.value;
    setText(val);
    const modeMatch = val.match(/^\/(\w+)$/);
    if (modeMatch) {
      const found = MODES.find((m) => m.id === modeMatch[1] || m.pill.toLowerCase() === modeMatch[1]);
      if (found) { setMode(found.id); setText(""); }
    }
  };

  return (
    <div className="border-t border-neutral-800 bg-neutral-950 px-4 pt-3 pb-4 flex-shrink-0">
      {/* Mode pills */}
      <div className="flex gap-1.5 mb-2.5 overflow-x-auto pb-1 scrollbar-hide">
        {MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => setMode(m.id)}
            className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs whitespace-nowrap flex-shrink-0 border transition-all ${
              mode === m.id
                ? "bg-white text-black border-white font-medium"
                : "text-neutral-400 border-neutral-800 hover:bg-neutral-800 hover:text-neutral-200"
            }`}
          >
            <span>{m.icon}</span> {m.pill}
          </button>
        ))}
      </div>

      {/* File chips */}
      {files.length > 0 && (
        <div className="flex gap-2 flex-wrap mb-2">
          {files.map((f, i) => {
            const ext = f.name.split(".").pop().toLowerCase();
            return (
              <div key={i} className="flex items-center gap-1.5 px-2.5 py-1 bg-neutral-900 border border-neutral-800 rounded-md text-xs text-neutral-400">
                <span>{FILE_ICONS[ext] || "📁"}</span>
                <span className="max-w-[120px] truncate">{f.name}</span>
                <button onClick={() => removeFile(i)} className="text-neutral-600 hover:text-red-400 ml-0.5 transition-colors">×</button>
              </div>
            );
          })}
        </div>
      )}

      {/* Input box */}
      <div className="flex items-end gap-2 bg-neutral-900 border border-neutral-800 rounded-xl px-3 py-2 focus-within:border-neutral-700 transition-colors">
        <textarea
          rows={1}
          value={text}
          onChange={handleChange}
          onKeyDown={onKeyDown}
          placeholder={`Describe what you want (${MODES.find((m) => m.id === mode)?.label})… or type / to switch mode`}
          className="flex-1 bg-transparent text-sm text-neutral-100 placeholder-neutral-600 resize-none outline-none leading-relaxed min-h-[40px] max-h-[140px] overflow-y-auto"
          style={{ height: "auto" }}
          onInput={(e) => { e.target.style.height = "auto"; e.target.style.height = Math.min(e.target.scrollHeight, 140) + "px"; }}
        />
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {/* File upload */}
          <label className="w-8 h-8 flex items-center justify-center rounded-lg border border-neutral-800 text-neutral-500 hover:text-neutral-300 hover:bg-neutral-800 cursor-pointer transition-colors text-base">
            📎
            <input ref={fileRef} type="file" className="hidden" multiple accept=".pdf,.png,.jpg,.jpeg,.txt,.md,.py,.js,.ts,.json,.csv" onChange={handleFiles} />
          </label>
          {/* Options */}
          <button className="w-8 h-8 flex items-center justify-center rounded-lg border border-neutral-800 text-neutral-500 hover:text-neutral-300 hover:bg-neutral-800 transition-colors text-base">
            ⚙
          </button>
          {/* Send */}
          <button
            onClick={enhance}
            disabled={!text.trim() || loading}
            className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all text-sm font-bold ${
              text.trim() && !loading
                ? "bg-white text-black hover:bg-neutral-200"
                : "bg-neutral-800 text-neutral-600 cursor-not-allowed"
            }`}
          >
            {loading ? "…" : "↑"}
          </button>
        </div>
      </div>

      <p className="text-center text-[10px] text-neutral-700 mt-2">
        Enter to enhance · Shift+Enter for new line · / to switch mode
      </p>
    </div>
  );
}
```

---

### `frontend/src/components/PromptLibrary.jsx`

```jsx
import { useState, useEffect } from "react";

export default function PromptLibrary({ onSelect }) {
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    fetch(`http://localhost:8000/library/search?q=${encodeURIComponent(query)}`)
      .then((r) => r.json())
      .then(setItems)
      .catch(() => setItems([]));
  }, [query]);

  return (
    <div className="w-full h-full flex flex-col bg-neutral-950">
      <div className="p-4 border-b border-neutral-800">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search your prompt library…"
          className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm text-neutral-200 placeholder-neutral-600 outline-none focus:border-neutral-700"
        />
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => onSelect(item)}
            className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-neutral-900 transition-colors"
          >
            <div className="text-xs font-medium text-neutral-200 truncate">{item.name || "Untitled"}</div>
            <div className="text-[11px] text-neutral-500 truncate mt-0.5">{item.enhanced_prompt}</div>
            <div className="flex gap-1.5 mt-1">
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-500">{item.mode}</span>
              <span className="text-[10px] text-neutral-600">{new Date(item.created_at).toLocaleDateString()}</span>
            </div>
          </button>
        ))}
        {items.length === 0 && (
          <p className="text-xs text-neutral-600 text-center mt-8">No saved prompts yet. Enhance something!</p>
        )}
      </div>
    </div>
  );
}
```

---

### `frontend/vite.config.js`

```js
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
      },
    },
  },
});
```

---

### `frontend/package.json`

```json
{
  "name": "promptforge-frontend",
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.3.1",
    "autoprefixer": "^10.4.19",
    "postcss": "^8.4.40",
    "tailwindcss": "^3.4.9",
    "vite": "^5.4.0"
  }
}
```

---

### `frontend/tailwind.config.js`

```js
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      animation: {
        bounce: "bounce 1s infinite",
      },
    },
  },
  plugins: [],
};
```

---

### `frontend/index.html`

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>PromptForge</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

---

### `frontend/src/main.jsx`

```jsx
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

---

### `frontend/src/index.css`

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

* { box-sizing: border-box; }
body { margin: 0; background: #0a0a0b; color: #e5e5e5; font-family: -apple-system, BlinkMacSystemFont, "Inter", sans-serif; }

.scrollbar-hide::-webkit-scrollbar { display: none; }
.scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }

textarea { font-family: inherit; }
```

---

## 🔌 BACKEND — FASTAPI CORE

### `backend/main.py`

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import enhance, library, files, models

app = FastAPI(title="PromptForge API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(enhance.router)
app.include_router(library.router)
app.include_router(files.router)
app.include_router(models.router)
```

---

### `backend/routers/enhance.py`

```python
from fastapi import APIRouter
from pydantic import BaseModel
import httpx, json

router = APIRouter(prefix="/enhance", tags=["enhance"])

OLLAMA_URL = "http://localhost:11434"

class EnhanceRequest(BaseModel):
    raw_prompt: str
    mode: str
    model: str = "hermes3:8b"
    context: str = ""

@router.post("")
async def enhance_prompt(req: EnhanceRequest):
    from services.meta_prompts import META_PROMPTS
    system = META_PROMPTS.get(req.mode, META_PROMPTS["chat"])
    user_msg = req.raw_prompt
    if req.context:
        user_msg += f"\n\nContext:\n{req.context}"

    async with httpx.AsyncClient(timeout=60) as client:
        res = await client.post(f"{OLLAMA_URL}/api/chat", json={
            "model": req.model,
            "stream": False,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": user_msg},
            ],
        })
    raw = res.json()["message"]["content"]
    try:
        cleaned = raw.replace("```json", "").replace("```", "").strip()
        return json.loads(cleaned)
    except Exception:
        return {"prompt": raw, "added_elements": [], "notes": None}
```

---

### `backend/routers/files.py`

```python
from fastapi import APIRouter, UploadFile, File
import fitz  # PyMuPDF
import io

router = APIRouter(prefix="/upload", tags=["files"])

@router.post("")
async def upload_file(file: UploadFile = File(...)):
    content = await file.read()
    filename = file.filename or ""
    ext = filename.rsplit(".", 1)[-1].lower()

    if ext == "pdf":
        doc = fitz.open(stream=content, filetype="pdf")
        text = "\n".join(page.get_text() for page in doc)
        return {"type": "pdf", "filename": filename, "text": text[:8000], "pages": len(doc)}

    elif ext in ("txt", "md", "py", "js", "ts", "jsx", "tsx", "json", "csv"):
        text = content.decode("utf-8", errors="replace")
        return {"type": ext, "filename": filename, "text": text[:8000]}

    elif ext in ("png", "jpg", "jpeg", "webp"):
        # Vision model describes the image
        import base64, httpx
        b64 = base64.b64encode(content).decode()
        async with httpx.AsyncClient(timeout=60) as client:
            res = await client.post("http://localhost:11434/api/generate", json={
                "model": "gemma4:e4b",
                "prompt": "Describe this image in detail for use as an AI image generation prompt. Include: subject, style, lighting, mood, color palette, composition.",
                "images": [b64],
                "stream": False,
            })
        description = res.json().get("response", "")
        return {"type": "image", "filename": filename, "text": description}

    return {"type": "unknown", "filename": filename, "text": ""}
```

---

### `backend/routers/library.py`

```python
from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional
import sqlite3, json
from datetime import datetime

router = APIRouter(prefix="/library", tags=["library"])
DB = "promptforge.db"

def get_db():
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    conn.execute("""
        CREATE TABLE IF NOT EXISTS prompts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT,
            mode TEXT,
            model TEXT,
            raw_prompt TEXT,
            enhanced_prompt TEXT,
            negative_prompt TEXT,
            added_elements TEXT,
            tags TEXT,
            created_at TEXT
        )
    """)
    conn.commit()
    return conn

class SaveRequest(BaseModel):
    name: Optional[str] = None
    mode: str
    model: str
    raw_prompt: str
    enhanced_prompt: str
    negative_prompt: Optional[str] = None
    added_elements: Optional[list] = []
    tags: Optional[list] = []

@router.post("/save")
async def save_prompt(req: SaveRequest):
    conn = get_db()
    conn.execute(
        "INSERT INTO prompts (name,mode,model,raw_prompt,enhanced_prompt,negative_prompt,added_elements,tags,created_at) VALUES (?,?,?,?,?,?,?,?,?)",
        (req.name, req.mode, req.model, req.raw_prompt, req.enhanced_prompt,
         req.negative_prompt, json.dumps(req.added_elements), json.dumps(req.tags),
         datetime.utcnow().isoformat())
    )
    conn.commit()
    return {"status": "saved"}

@router.get("/search")
async def search_prompts(q: str = "", mode: str = "", limit: int = 50):
    conn = get_db()
    query = "SELECT * FROM prompts WHERE 1=1"
    params = []
    if q:
        query += " AND (raw_prompt LIKE ? OR enhanced_prompt LIKE ? OR name LIKE ?)"
        params.extend([f"%{q}%", f"%{q}%", f"%{q}%"])
    if mode:
        query += " AND mode = ?"
        params.append(mode)
    query += " ORDER BY created_at DESC LIMIT ?"
    params.append(limit)
    rows = conn.execute(query, params).fetchall()
    return [dict(r) for r in rows]
```

---

### `backend/routers/models.py`

```python
from fastapi import APIRouter
import httpx

router = APIRouter(prefix="/models", tags=["models"])

@router.get("")
async def list_models():
    async with httpx.AsyncClient(timeout=10) as client:
        res = await client.get("http://localhost:11434/api/tags")
    return res.json()
```

---

### `backend/requirements.txt`

```
fastapi
uvicorn[standard]
httpx
pymupdf
pdfplumber
python-docx
python-multipart
chromadb
sqlmodel
pillow
pydantic
```

---

*Built for the creator who knows what they want but hasn't found the words yet.*
