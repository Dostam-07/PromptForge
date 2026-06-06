---
mode: null
platform: null
model: ""
timestamp: "2026-06-06T12:00:00Z"
messages_count: 0
---

# PromptForge — Session Context

## Project Overview

PromptForge is a **local AI prompt enhancement studio** — a web UI that connects to Ollama and helps users craft production-quality prompts for every AI use case (coding, image gen, video gen, project planning, creative writing, research, etc.).

### Architecture

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite 5 + TailwindCSS 3 |
| Backend | FastAPI (Python 3.10+) |
| LLM Runtime | Ollama (local REST API at localhost:11434) |
| Database | SQLite (prompt library) |
| File Parsing | PyMuPDF, plain text, Ollama vision models |

### Directory Structure

```
promptforge/
├── backend/
│   ├── main.py                      # FastAPI entry point
│   ├── requirements.txt             # Python dependencies
│   ├── promptforge.db               # SQLite database
│   ├── session_context.md           # Persistent session context file (auto-managed)
│   ├── routers/
│   │   ├── __init__.py
│   │   ├── enhance.py               # POST /enhance, POST /enhance/chat
│   │   ├── files.py                 # POST /upload
│   │   ├── library.py               # POST /library/save, GET /library/search
│   │   ├── models.py                # GET /models
│   │   └── context.py               # NEW: POST /api/context/save, GET /api/context/load, GET /api/context/path
│   └── services/
│       ├── __init__.py
│       └── meta_prompts.py          # Updated: BRAINSTORM_DEDICATED_SYSTEM_PROMPT, improved CONVERSATION_TO_PROMPT_PREFIX
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── src/
│       ├── main.jsx
│       ├── index.css                # Updated: fadeIn animation, smooth transitions, mobile max-width
│       ├── App.jsx                  # Updated: brainstorm state, context handoff, context file, localStorage, sidebar drawer
│       ├── components/
│       │   ├── Sidebar.jsx          # Updated: 🧠 Brainstorm entry, left-border accents, hover tooltips, mobile drawer support
│       │   ├── Topbar.jsx           # Updated: mode icon display, brainstorm label, hamburger menu, responsive dropdown
│       │   ├── ChatArea.jsx         # Updated: brainstorm EmptyState, mode badge on enhanced cards, fadeIn animation
│       │   ├── InputBar.jsx         # Updated: brainstorm pill, command palette, dynamic placeholder, auto-resize, suggestion banners
│       │   ├── PromptLibrary.jsx    # Unchanged
│       │   ├── CopyButton.jsx       # Unchanged
│       │   ├── PlatformTags.jsx     # Unchanged
│       │   ├── CommandPalette.jsx   # NEW: floating slash command palette on /
│       │   └── Toast.jsx            # NEW: non-blocking notification toast
│       ├── constants/
│       │   ├── modes.js             # Updated: BRAINSTORM_MODE constant, /brainstorm parsing, SLASH_COMMANDS palette data
│       │   ├── platforms.js         # Unchanged
│       │   └── platformGuides.js    # Unchanged
│       ├── hooks/
│       │   └── useModels.js         # Unchanged
│       ├── lib/
│       │   ├── ollama.js            # Updated: BRAINSTORM_SYSTEM_FULL, isBrainstorm param in brainstorm()
│       │   └── providerIntent.js    # Unchanged
│       └── data/
│           └── library-examples.json # Unchanged
├── .kiro/specs/promptforge-ui-ux-improvements/
│   ├── .config.kiro
│   └── requirements.md              # Detailed requirements spec (reference)
├── local-prompt-enhancer-spec.md    # Original master spec document
├── README.md
└── session-context.md               # This file — persistent session context
```

## All Changes Implemented

### Phase 1: Dedicated `/brainstorm` Mode ✅
- **`BRAINSTORM_DEDICATED_SYSTEM_PROMPT`** added to `backend/services/meta_prompts.py` — instructs model to explore ideas, ask one question per turn, stay under 120 words, never write final prompt
- **`BRAINSTORM_MODE`** constant in `frontend/src/constants/modes.js` (icon: 🧠, color: amber `#BA7517`)
- **Sidebar** — "Brainstorm" entry between "General chat" and "Prompt modes" with accent stripe and tooltip
- **Topbar** — displays 🧠 with amber color when brainstorm active
- **ChatArea** — brainstorm-specific EmptyState with starter questions and quick-action buttons
- **InputBar** — brainstorm mode pill with amber styling, dismiss button
- **Suggestion banner** — when brainstorm active and messages exist, shows `/image`, `/code` etc. quick buttons
- **`/brainstorm` slash command** — activates mode with entry message explaining the flow

### Phase 2: Context-Aware Mode Switching ✅
- When `/image`, `/code`, etc. typed mid-conversation → immediately triggers enhancement with full message history
- **`handleSubmit`** in App.jsx detects mode slash command + existing messages → performs context handoff
- **`CONVERSATION_TO_PROMPT_PREFIX`** improved — instructs distillation, not transcription; documents assumptions in `notes`
- Works from brainstorm mode: exits brainstorm, activates target mode, passes all brainstorm context to enhancement

### Phase 3: Persistent `.md` Context File ✅
- **`backend/routers/context.py`** — NEW endpoint:
  - `POST /api/context/save` — saves session (mode, platform, model, messages, brainstorm state) as Markdown with YAML frontmatter
  - `GET /api/context/load` — loads and parses session from Markdown file
  - `GET /api/context/path` — returns current context file path
  - Preserves user `## Notes` section across saves
- **`backend/main.py`** — registers context router
- **`App.jsx`** — auto-loads context on startup, auto-saves debounced after message changes
- **`Toast.jsx`** — non-blocking notification component
- Configurable via `PROMPTFORGE_CONTEXT_FILE` env var (defaults to `backend/session_context.md`)

### Phase 4: UI/UX Polish ✅
- **Left-border accent stripes** on active sidebar items (color-coded per mode)
- **Mode icon in Topbar** — shows alongside mode label with accent color
- **Mode badge on enhanced cards** — shows mode icon + label before "✦ Enhanced prompt"
- **ThinkingMessage fadeIn** — `animate-fadeIn` CSS class (opacity 0→1, translateY 4px→0, 150ms)
- **FadeIn animation defined** in `index.css` as `@keyframes fadeIn`
- **Smooth 150ms transitions** — applied globally to all interactive elements in `index.css`
- **InputBar auto-resize** — textarea expands up to 160px, then scrolls
- **Dynamic placeholder** — changes per mode ("In Image mode — describe your scene…")
- **Hamburger menu** — mobile sidebar toggle in Topbar
- **Mobile drawer** — sidebar slides in/out with backdrop overlay on screens < 640px
- **Responsive dropdown** — model picker capped at `calc(100vw - 2rem)` on mobile
- **Mobile message width** — `max-w-[90%]` on narrow viewports (was 78%)
- **Hover tooltips** on sidebar mode items describing use cases

### Phase 5: Slash Command Palette ✅
- **`CommandPalette.jsx`** — floating palette appears above InputBar when `/` is typed
- Lists all 14 commands with icons and descriptions
- Real-time filtering by prefix match
- Arrow key navigation (↑↓), Enter/Tab to select, Escape to dismiss
- Visual feedback: highlight on current selection
- Footer with keyboard hints

### Phase 6: Session State Integrity ✅
- **Messages not cleared** on mode switch via sidebar
- **Previous mode stored** when entering brainstorm (`prevMode` state) — restorable on cancel
- **Model persisted** to `localStorage` (`promptforge-last-model`) — restored on startup
- **"✦ Prompt it" remains visible** after context handoff
- **New session** resets all state: messages, files, mode, platform, brainstorm, prevMode

## Conversation
<!-- Messages will be appended here by the app -->

## New Features Added

### Desktop Notifications (like Claude)
- **File**: `frontend/src/hooks/useNotification.js` — NEW
- Requests browser Notification API permission on first user click
- Sends desktop notification when:
  - Brainstorm response is ready ("Brainstorm response is ready")
  - Enhanced prompt is generated ("Your [mode] prompt is ready")
  - Clarifying questions need input ("I need some details to refine your prompt")
- Gracefully falls back if permission denied or API unavailable
- Wired into: `sendChat()`, `performEnhance()`, `handleClarifyAnswer()`, and `runEnhance()` in App.jsx

### Interactive Prompt Refinement (Clarifying Questions)
- **File**: `frontend/src/lib/ollama.js` — added 3 new exports:
  - `needsClarification(text)` — checks if prompt is vague (< 10 words or < 40 chars)
  - `generateClarifyingQuestions(model, mode, prompt)` — asks Ollama to generate 4-5 domain-specific questions
  - `enhanceWithAnswers({model, mode, originalPrompt, qaPairs, targetPlatform})` — enhances using Q&A pairs
- **Component**: `ClarifyQuestions` in `ChatArea.jsx` — interactive form with:
  - All questions shown at once with text inputs
  - Tab/Enter navigation between fields
  - "✦ Generate prompt" button (enabled when all answered)
  - Amber accent styling matching brainstorm theme
- **Flow**:
  1. User submits vague prompt (e.g., "a cat picture")
  2. `runEnhance()` detects clarification needed via `needsClarification()`
  3. Questions generated via Ollama, displayed as interactive card
  4. Desktop notification: "I need some details to refine your prompt"
  5. User fills in answers, clicks "Generate prompt"
  6. `enhanceWithAnswers()` produces final enhanced prompt
  7. Desktop notification: "Your [mode] prompt is ready"
- **Fallback**: If question generation fails, falls through to normal enhancement

### Bugs Fixed
- **ChatArea UserMessage**: `max-w` had duplicate values (`max-w-[78%] sm:max-w-[78%] max-w-[90%]` → last wins on all screens). Fixed to `max-w-[90%] sm:max-w-[78%]` so mobile gets 90%, desktop gets 78%
- **App.jsx function ordering**: `performEnhance` was defined after `runEnhance` which called it, causing ReferenceError. Fixed by reordering declarations
- **ClarifyQuestions keydown**: `.clarify-group` class was missing from the wrapping div, causing the input navigation (`closest()`) to fail. Added class

## Notes
<!-- User-editable notes preserved across saves -->
- All 6 original phases + 2 new features implemented and verified
- Frontend: `npx vite build` succeeds (48 modules, no errors)
- Backend: `py_compile` passes on all 9 Python files
