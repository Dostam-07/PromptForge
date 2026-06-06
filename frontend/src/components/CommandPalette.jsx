import { useState, useEffect, useRef, useCallback } from "react";
import { SLASH_COMMANDS } from "../constants/modes";

export default function CommandPalette({ onSelect, onClose }) {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);

  const filtered = query
    ? SLASH_COMMANDS.filter(
        (cmd) =>
          cmd.command.includes(query.toLowerCase()) ||
          cmd.description.toLowerCase().includes(query.toLowerCase())
      )
    : SLASH_COMMANDS;

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((i) => Math.min(i + 1, filtered.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        if (filtered[selectedIndex]) {
          onSelect(filtered[selectedIndex].command);
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    },
    [filtered, selectedIndex, onSelect, onClose]
  );

  return (
    <div
      className="absolute bottom-full left-0 right-0 mb-2 bg-surface-200 border border-border rounded-2xl shadow-2xl overflow-hidden z-50 animate-slide-up"
      onKeyDown={handleKeyDown}
    >
      <div className="p-2.5 border-b border-border">
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter commands…"
          className="w-full bg-surface border border-border rounded-xl px-3 py-1.5 text-sm text-neutral-200 placeholder-neutral-500 outline-none"
        />
      </div>
      <div className="max-h-56 overflow-y-auto p-1.5">
        {filtered.length === 0 ? (
          <p className="text-xs text-neutral-500 text-center py-4">No matching commands</p>
        ) : (
          filtered.map((cmd, i) => (
            <button
              key={cmd.command}
              onClick={() => onSelect(cmd.command)}
              onMouseEnter={() => setSelectedIndex(i)}
              className={`w-full text-left flex items-center gap-2.5 px-3 py-2.5 text-xs rounded-xl transition-all duration-100 ${
                i === selectedIndex
                  ? "bg-violet-600/15 text-violet-300"
                  : "text-neutral-400 hover:bg-surface-100 hover:text-neutral-200"
              }`}
            >
              <span className="flex-shrink-0 w-5 text-center text-sm">{cmd.icon || "/"}</span>
              <span className="font-semibold flex-shrink-0 text-[11px]">/{cmd.command}</span>
              <span className="text-neutral-500 truncate text-[11px]">{cmd.description}</span>
            </button>
          ))
        )}
      </div>
      <div className="p-2 border-t border-border text-[10px] text-neutral-600 text-center">
        ↑↓ Navigate · Enter select · Esc close
      </div>
    </div>
  );
}
