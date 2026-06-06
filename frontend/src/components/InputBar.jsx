import { useState, useRef, useCallback } from "react";
import { MODES, BRAINSTORM_MODE, parseSlashInput, SLASH_COMMANDS } from "../constants/modes";
import { slashPlatformToken, platformToMode } from "../lib/providerIntent";
import { getPlatform } from "../constants/platforms";
import CommandPalette from "./CommandPalette";

const FILE_ICONS = {
  pdf: "📄",
  png: "🖼️",
  jpg: "🖼️",
  jpeg: "🖼️",
  py: "🐍",
  js: "📜",
  ts: "📘",
  json: "🗂️",
  csv: "📊",
  md: "📝",
};

function parseSlashCommand(val) {
  const base = parseSlashInput(val);
  if (base.command) return base;

  const match = val.trim().match(/^\/([\w-]+)(?:\s+([\s\S]*))?$/);
  if (!match) return base;

  const platform = slashPlatformToken(match[1]);
  if (platform) {
    return {
      command: "platform",
      platform,
      mode: platformToMode(platform),
      text: (match[2] || "").trim(),
    };
  }
  return base;
}

function ModeBadge({ icon, label, color, onRemove }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium transition-all duration-150"
      style={{
        borderColor: color + "44",
        background: color + "15",
        color,
      }}
    >
      <span>{icon}</span>
      {label}
      {onRemove && (
        <button onClick={onRemove} className="opacity-50 hover:opacity-100 ml-0.5 transition-opacity">×</button>
      )}
    </span>
  );
}

export default function InputBar({
  mode,
  setMode,
  clearMode,
  brainstormMode,
  setBrainstormMode,
  targetPlatform,
  setTargetPlatform,
  loading,
  hasUserMessages,
  onSubmit,
  onPromptIt,
  files,
  setFiles,
  onFileError,
}) {
  const [text, setText] = useState("");
  const [showPalette, setShowPalette] = useState(false);
  const fileRef = useRef(null);
  const textareaRef = useRef(null);

  const currentMode = mode ? MODES.find((m) => m.id === mode) : null;
  const currentPlatform = targetPlatform ? getPlatform(targetPlatform) : null;
  const isBrainstorm = brainstormMode === true;

  const handleFiles = async (e) => {
    const newFiles = Array.from(e.target.files || []);
    const enriched = await Promise.all(
      newFiles.map(async (file) => {
        try {
          const form = new FormData();
          form.append("file", file);
          const res = await fetch("/api/upload", { method: "POST", body: form });
          if (res.ok) {
            const data = await res.json();
            if (data.error) {
              onFileError?.(data.error);
              return null;
            }
            return { ...file, extractedText: data.text, fileType: data.type };
          }
        } catch { /* backend optional */ }
        return file;
      })
    );
    setFiles((prev) => [...prev, ...enriched.filter(Boolean)]);
    e.target.value = "";
  };

  const removeFile = (i) => setFiles((prev) => prev.filter((_, idx) => idx !== i));

  const submit = () => {
    if (!text.trim() || loading) return;
    const val = text.trim();
    setText("");
    setShowPalette(false);
    onSubmit(val, parseSlashCommand(val));
  };

  const onKeyDown = (e) => {
    if (showPalette) return;

    if (e.key === "Enter" && e.ctrlKey) {
      e.preventDefault();
      if (hasUserMessages && !loading) onPromptIt();
      return;
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const handleChange = useCallback((e) => {
    const val = e.target.value;
    setText(val);

    const el = e.target;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 160) + "px";

    if (val === "/") {
      setShowPalette(true);
    } else if (!val.startsWith("/")) {
      setShowPalette(false);
    }
  }, []);

  const handlePaletteSelect = useCallback(
    (command) => {
      setText("");
      setShowPalette(false);
      textareaRef.current?.focus();

      const foundMode = MODES.find((m) => m.id === command);
      if (foundMode) {
        if (hasUserMessages) {
          onSubmit(`/${command}`, { command: "mode", mode: command, text: "" });
        } else {
          setMode(command);
        }
        return;
      }

      if (command === "brainstorm") {
        setBrainstormMode?.(true);
        return;
      }

      if (command === "prompt") {
        if (hasUserMessages && !loading) onPromptIt();
        return;
      }

      if (command === "prd") {
        setText("/prd ");
        setShowPalette(false);
        textareaRef.current?.focus();
        return;
      }

      if (command === "search") {
        setText("/search ");
        setShowPalette(false);
        textareaRef.current?.focus();
        return;
      }

      const plat = slashPlatformToken(command);
      if (plat) {
        setTargetPlatform(plat);
        const inferredMode = mode || platformToMode(plat);
        if (!mode) setMode(inferredMode);
        return;
      }
    },
    [hasUserMessages, loading, setMode, setBrainstormMode, setTargetPlatform, mode, onSubmit, onPromptIt]
  );

  const getPlaceholder = () => {
    if (isBrainstorm) return "Tell me what you're thinking about…";
    if (currentMode) return `In ${currentMode.label} mode — describe your ${currentMode.pill.toLowerCase()} idea…`;
    return 'Message… or "give me a prompt for Claude"';
  };

  const canPromptIt = hasUserMessages && (mode || targetPlatform) && !isBrainstorm;

  return (
    <div className="border-t border-border bg-surface/80 backdrop-blur-sm px-4 pt-3 pb-4 flex-shrink-0">
      {/* Badges & actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {isBrainstorm && (
            <ModeBadge
              icon={BRAINSTORM_MODE.icon}
              label={BRAINSTORM_MODE.label}
              color={BRAINSTORM_MODE.color}
              onRemove={() => setBrainstormMode?.(false)}
            />
          )}
          {currentMode && !isBrainstorm && (
            <ModeBadge
              icon={currentMode.icon}
              label={currentMode.label}
              color={currentMode.color}
              onRemove={clearMode}
            />
          )}
          {currentPlatform && (
            <ModeBadge
              icon="→"
              label={currentPlatform.name}
              color={currentPlatform.color}
              onRemove={() => setTargetPlatform(null)}
            />
          )}
          {!currentMode && !isBrainstorm && !currentPlatform && (
            <p className="text-[11px] text-neutral-600">
              Chat freely · <span className="text-neutral-500">/brainstorm</span>{" "}
              <span className="text-neutral-500">/claude</span>{" "}
              <span className="text-neutral-500">/opencode</span>
            </p>
          )}
        </div>

        {canPromptIt && (
          <button
            onClick={onPromptIt}
            disabled={loading}
            className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-violet-600 to-violet-500 hover:from-violet-500 hover:to-violet-400 text-white transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0 shadow-lg shadow-violet-900/20"
          >
            ✦ Prompt it
          </button>
        )}
      </div>

      {/* Brainstorm quick-actions */}
      {isBrainstorm && hasUserMessages && (
        <div className="flex flex-wrap gap-1.5 mb-2.5">
          {[
            { label: "/image → Generate", mode: "image" },
            { label: "/code → Generate", mode: "code" },
            { label: "/video → Generate", mode: "video" },
            { label: "/project → Generate", mode: "project" },
          ].map((s) => (
            <button
              key={s.mode}
              onClick={() => {
                setText("");
                onSubmit(`/${s.mode}`, { command: "mode", mode: s.mode, text: "" });
              }}
              className="px-2.5 py-1 rounded-lg text-[10px] text-neutral-500 border border-border bg-surface-100 hover:bg-surface-200 hover:text-neutral-300 transition-all duration-150"
            >
              {s.label}
            </button>
          ))}
        </div>
      )}

      {loading && (
        <p className="text-xs text-neutral-500 animate-pulse mb-2 flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-ping" />
          Thinking… first model load can take 1–3 min
        </p>
      )}

      {/* File list */}
      {files.length > 0 && (
        <div className="flex gap-2 flex-wrap mb-2">
          {files.map((f, i) => {
            const ext = f.name.split(".").pop().toLowerCase();
            return (
              <div
                key={i}
                className="flex items-center gap-1.5 px-2.5 py-1 bg-surface-100 border border-border rounded-xl text-xs text-neutral-400"
              >
                <span>{FILE_ICONS[ext] || "📁"}</span>
                <span className="max-w-[120px] truncate">{f.name}</span>
                <button
                  onClick={() => removeFile(i)}
                  className="text-neutral-600 hover:text-red-400 ml-0.5 transition-colors duration-150"
                >
                  ×
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Input area */}
      <div className="relative flex items-end gap-2 bg-surface-100 border border-border rounded-2xl px-4 py-2.5 focus-within:border-neutral-700 transition-all duration-150 shadow-sm">
        {showPalette && (
          <CommandPalette
            onSelect={handlePaletteSelect}
            onClose={() => setShowPalette(false)}
          />
        )}
        <textarea
          ref={textareaRef}
          rows={1}
          value={text}
          onChange={handleChange}
          onKeyDown={onKeyDown}
          disabled={loading}
          placeholder={getPlaceholder()}
          className="flex-1 bg-transparent text-sm text-neutral-100 placeholder-neutral-600 resize-none outline-none leading-relaxed min-h-[40px] max-h-[160px] overflow-y-auto disabled:opacity-50"
        />
        <div className="flex items-center gap-1.5 flex-shrink-0 pb-0.5">
          <label className="w-8 h-8 flex items-center justify-center rounded-xl border border-border text-neutral-500 hover:text-neutral-300 hover:bg-surface-200 cursor-pointer transition-all duration-150">
            <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
              <path d="M7.5 1v13M1 7.5h13M1 7.5l2-2M1 7.5l2 2M14 7.5l-2-2M14 7.5l-2 2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              <circle cx="7.5" cy="7.5" r="6" stroke="currentColor" strokeWidth="1.2" />
            </svg>
            <input
              ref={fileRef}
              type="file"
              className="hidden"
              multiple
              accept=".pdf,.png,.jpg,.jpeg,.txt,.md,.py,.js,.ts,.json,.csv"
              onChange={handleFiles}
            />
          </label>
          <button
            onClick={submit}
            disabled={!text.trim() || loading}
            className={`w-8 h-8 flex items-center justify-center rounded-xl transition-all duration-150 text-sm font-bold ${
              text.trim() && !loading
                ? "bg-white text-black hover:bg-neutral-200 shadow-sm"
                : "bg-surface-200 text-neutral-600 cursor-not-allowed"
            }`}
          >
            {loading ? "…" : "↑"}
          </button>
        </div>
      </div>

      <p className="text-center text-[10px] text-neutral-600 mt-2.5">
        {isBrainstorm
          ? "/image /code /video to generate · / to see commands · Enter to chat"
          : "/image /code · /brainstorm · / to see commands · Ctrl+Enter to Prompt it"}
      </p>
    </div>
  );
}
