import { MODES, BRAINSTORM_MODE } from "../constants/modes";

const BRAINSTORM = BRAINSTORM_MODE;

const MODE_HINTS = {
  image: "Cinematic, photorealistic, anime, or concept art images",
  video: "Sora, Runway, Kling, or Pika video prompts",
  code: "Cursor, Copilot, OpenCode — coding with frameworks and tests",
  project: "PRDs, roadmaps, tech specs, and project plans",
  agent: "System prompts for AI agents with tools and guardrails",
  creative: "Creative writing with POV, tone, pacing, and sensory detail",
  research: "Structured research queries with citations and methodology",
  chat: "Clearer, more specific conversational prompts",
};

function NavButton({ active, color, icon, label, onClick, hint, showDot }) {
  return (
    <button
      onClick={onClick}
      title={hint}
      className={`group relative w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-left transition-all duration-150 ${
        active
          ? "bg-surface-200 text-neutral-100 font-medium shadow-sm"
          : "text-neutral-500 hover:text-neutral-300 hover:bg-surface-100"
      }`}
    >
      {active && (
        <span
          className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-full"
          style={{ background: color || "#a3a3a3" }}
        />
      )}
      <span className="flex-shrink-0 text-base">{icon}</span>
      <span className="flex-1 truncate">{label}</span>
      {showDot !== undefined && (
        <span
          className="w-1.5 h-1.5 rounded-full flex-shrink-0 opacity-60"
          style={{ background: color || "#a3a3a3" }}
        />
      )}
    </button>
  );
}

function SectionHeader({ children }) {
  return (
    <div className="px-3 pt-4 pb-1 text-[10px] font-semibold text-neutral-600 uppercase tracking-[0.12em] select-none">
      {children}
    </div>
  );
}

export default function Sidebar({ mode, setMode, brainstormMode, setBrainstormMode, clearMode, onNew, ollamaOk, onMobileClose, sessions = [], currentSessionId, onSwitchSession, onDeleteSession }) {
  const isBrainstorm = brainstormMode === true;

  const handleClick = (handler) => {
    handler();
    onMobileClose?.();
  };

  return (
    <aside className="w-56 flex-shrink-0 bg-surface border-r border-border flex flex-col h-full">
      {/* Brand */}
      <div className="p-3 border-b border-border">
        <div className="flex items-center gap-2.5 px-1 py-1">
          <div className="w-7 h-7 bg-gradient-to-br from-white to-neutral-300 rounded-lg flex items-center justify-center text-black text-sm font-bold shadow-sm">
            P
          </div>
          <span className="text-sm font-semibold text-neutral-100 tracking-tight">PromptForge</span>
        </div>
        <button
          onClick={() => handleClick(onNew)}
          className="mt-2.5 w-full flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs text-neutral-500 border border-border hover:border-neutral-700 hover:text-neutral-300 hover:bg-surface-100 transition-all duration-150"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="flex-shrink-0">
            <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          New session
        </button>
      </div>

      {/* Chat section */}
      <SectionHeader>Chat</SectionHeader>
      <nav className="px-2 pb-1 space-y-0.5">
        <NavButton
          active={mode === null && !isBrainstorm}
          color="#a3a3a3"
          icon="💬"
          label="General chat"
          onClick={() => handleClick(clearMode)}
          hint="Free conversation without a specific prompt mode"
        />
        <NavButton
          active={isBrainstorm}
          color={BRAINSTORM.color}
          icon={BRAINSTORM.icon}
          label={BRAINSTORM.label}
          onClick={() => handleClick(() => setBrainstormMode?.(true))}
          hint="Explore ideas collaboratively before committing to a prompt format"
          showDot
        />
      </nav>

      {/* Prompt modes */}
      <SectionHeader>Prompt modes</SectionHeader>
      <nav className="px-2 space-y-0.5 overflow-y-auto flex-1 min-h-0 scrollbar-hide">
        {MODES.map((m) => (
          <NavButton
            key={m.id}
            active={mode === m.id && !isBrainstorm}
            color={m.color}
            icon={m.icon}
            label={m.label}
            onClick={() => handleClick(() => setMode(m.id))}
            hint={MODE_HINTS[m.id]}
            showDot
          />
        ))}
      </nav>

      {/* History */}
      {sessions.length > 1 && (
        <div className="border-t border-border">
          <SectionHeader>History</SectionHeader>
          <nav className="px-2 pb-1 space-y-0.5 max-h-[180px] overflow-y-auto scrollbar-hide">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="group flex items-center gap-1"
              >
                <button
                  onClick={() => { onSwitchSession?.(s.id); onMobileClose?.(); }}
                  className={`flex-1 flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs text-left transition-all duration-150 ${
                    s.id === currentSessionId
                      ? "bg-surface-200 text-neutral-200 font-medium"
                      : "text-neutral-500 hover:text-neutral-300 hover:bg-surface-100"
                  }`}
                  title={`${s.preview || "Empty session"} — ${s.mode || "chat"}`}
                >
                  <span className="flex-1 truncate">{s.preview || "Empty session"}</span>
                  <span className="text-[10px] text-neutral-600 font-medium flex-shrink-0">{s.messageCount}</span>
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); onDeleteSession?.(s.id); }}
                  className="flex-shrink-0 w-6 h-6 flex items-center justify-center rounded-lg text-neutral-600 hover:text-red-400 hover:bg-red-950/30 opacity-0 group-hover:opacity-100 transition-all duration-150"
                  title="Delete session"
                >
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M2 3h8M4.5 3V2a1 1 0 011-1h1a1 1 0 011 1v1M3 3v7a1 1 0 001 1h4a1 1 0 001-1V3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M5 5.5v3M7 5.5v3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
            ))}
          </nav>
        </div>
      )}

      {/* Status */}
      <div className="p-3 border-t border-border">
        <div className="flex items-center gap-2.5 px-1 py-1">
          <span className={`relative flex w-2 h-2 flex-shrink-0 ${ollamaOk ? "" : ""}`}>
            <span className={`absolute inline-flex w-full h-full rounded-full opacity-75 ${ollamaOk ? "animate-ping bg-emerald-400" : ""}`} />
            <span className={`relative inline-flex w-2 h-2 rounded-full ${ollamaOk ? "bg-emerald-500" : "bg-red-500"}`} />
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium text-neutral-400 truncate">
              {ollamaOk ? "Ollama connected" : "Ollama offline"}
            </div>
            <div className="text-[10px] text-neutral-600">100% local</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
