import { useState, useRef, useEffect } from "react";
import { MODES, BRAINSTORM_MODE } from "../constants/modes";
import { getPlatform } from "../constants/platforms";

function ModelDropdown({ models, model, setModel, onClose, buttonRef }) {
  const ref = useRef(null);

  useEffect(() => {
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target) && !buttonRef?.current?.contains(e.target)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [onClose, buttonRef]);

  return (
    <div
      ref={ref}
      className="absolute right-0 top-10 z-50 w-56 bg-surface-200 border border-border rounded-2xl shadow-2xl overflow-hidden max-h-64 overflow-y-auto animate-fadeIn"
      style={{ maxWidth: "calc(100vw - 2rem)" }}
    >
      <div className="p-1.5 space-y-0.5">
        {models.map((m) => (
          <button
            key={m}
            onClick={() => {
              setModel(m);
              onClose();
            }}
            className={`w-full text-left px-3 py-2 text-xs rounded-xl transition-all duration-150 truncate ${
              m === model
                ? "bg-violet-600/20 text-violet-300 font-medium border border-violet-700/30"
                : "text-neutral-400 hover:bg-surface-100 hover:text-neutral-200"
            }`}
          >
            <div className="flex items-center gap-2">
              <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${m === model ? "bg-violet-400" : "bg-neutral-700"}`} />
              <span className="truncate">{m}</span>
              {m === model && <span className="ml-auto text-[9px] text-violet-400 font-medium">active</span>}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Topbar({
  mode,
  brainstormMode,
  model,
  models,
  setModel,
  targetPlatform,
  onClearPlatform,
  onLibrary,
  showLibrary,
  ollamaOk,
  onMenuToggle,
  onClearMessages,
  onExportMd,
}) {
  const [showModels, setShowModels] = useState(false);
  const dropdownRef = useRef(null);
  const current = mode ? MODES.find((m) => m.id === mode) : null;
  const plat = targetPlatform ? getPlatform(targetPlatform) : null;
  const isBrainstorm = brainstormMode === true;

  const activeIcon = isBrainstorm ? BRAINSTORM_MODE.icon : current?.icon || "💬";
  const activeLabel = isBrainstorm
    ? BRAINSTORM_MODE.label
    : current?.label || "Chat";
  const activeColor = isBrainstorm
    ? BRAINSTORM_MODE.color
    : current?.color || "#a3a3a3";

  const shortModel = model.length > 25 ? model.slice(0, 23) + "…" : model;

  return (
    <header className="h-12 flex-shrink-0 flex items-center gap-2 px-3 sm:px-4 border-b border-border bg-surface/80 backdrop-blur-sm">
      <button
        onClick={onMenuToggle}
        className="sm:hidden text-lg flex-shrink-0 text-neutral-500 hover:text-neutral-200 transition-colors duration-150"
        title="Toggle menu"
      >
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
          <path d="M3 9h12M3 4.5h12M3 13.5h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>

      <div className="flex items-center gap-2 px-2 py-1 rounded-xl bg-surface-100 border border-border/50">
        <span className="text-sm" style={{ color: activeColor }}>{activeIcon}</span>
        <span className="text-xs font-medium text-neutral-300">{activeLabel}</span>
      </div>

      {plat && (
        <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 rounded-xl bg-surface-100 border border-border/50">
          <span className="text-[10px] text-neutral-500">→</span>
          <span className="text-xs font-medium" style={{ color: plat.color }}>{plat.name}</span>
          <button onClick={onClearPlatform} className="text-neutral-600 hover:text-neutral-300 ml-0.5">×</button>
        </div>
      )}

      <div className="flex-1" />

      {!ollamaOk && (
        <span className="text-[10px] text-red-400/80 hidden sm:inline">Ollama offline</span>
      )}

      <div className="relative flex-shrink-0" ref={dropdownRef}>
        <button
          onClick={() => setShowModels(!showModels)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs text-neutral-500 border border-border bg-surface-100 hover:border-neutral-700 hover:text-neutral-300 transition-all duration-150 max-w-[160px]"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="flex-shrink-0">
            <rect x="0.5" y="0.5" width="11" height="11" rx="2.5" stroke="currentColor" strokeWidth="0.8" />
            <path d="M4 4.5L6 6.5L8 4.5" stroke="currentColor" strokeWidth="0.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="truncate">{shortModel || "Select model"}</span>
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none" className={`flex-shrink-0 transition-transform duration-150 ${showModels ? "rotate-180" : ""}`}>
            <path d="M3 3.5l2 2 2-2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        {showModels && (
          <ModelDropdown
            models={models}
            model={model}
            setModel={setModel}
            onClose={() => setShowModels(false)}
            buttonRef={dropdownRef}
          />
        )}
      </div>

      <button
        onClick={onClearMessages}
        className="px-2.5 py-1.5 rounded-xl text-xs border border-border bg-surface-100 text-neutral-500 hover:border-red-800/40 hover:text-red-400 hover:bg-red-950/20 transition-all duration-150 flex-shrink-0 flex items-center gap-1.5"
        title="Clear messages"
      >
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
          <path d="M2 3h8M4.5 3V2a1 1 0 011-1h1a1 1 0 011 1v1M3 3v7a1 1 0 001 1h4a1 1 0 001-1V3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Clear
      </button>
      <button
        onClick={onLibrary}
        className={`px-2.5 py-1.5 rounded-xl text-xs border transition-all duration-150 flex-shrink-0 flex items-center gap-1.5 ${
          showLibrary
            ? "bg-violet-600/15 text-violet-300 border-violet-700/40"
            : "text-neutral-500 border-border bg-surface-100 hover:border-neutral-700 hover:text-neutral-300"
        }`}
      >
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
          <path d="M2 3h8M2 6h8M2 9h5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
        Library
      </button>
      <button
        onClick={onExportMd}
        className="px-2.5 py-1.5 rounded-xl text-xs border border-border bg-surface-100 text-neutral-500 hover:border-neutral-700 hover:text-neutral-300 transition-all duration-150 flex-shrink-0 flex items-center gap-1.5"
        title="Export session as Markdown"
      >
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
          <path d="M2 12V4l4 4 4-4v8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        Export
      </button>
    </header>
  );
}
