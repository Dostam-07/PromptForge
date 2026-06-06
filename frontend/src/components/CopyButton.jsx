import { useState } from "react";

export default function CopyButton({ text, label = "Copy", className = "" }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* ignore */ }
  };

  return (
    <button
      onClick={copy}
      disabled={!text}
      className={`px-2.5 py-1 rounded-lg text-[11px] border transition-all duration-150 disabled:opacity-40 ${
        copied
          ? "text-emerald-400 border-emerald-800/50 bg-emerald-950/50"
          : "text-neutral-500 border-border hover:bg-surface-100 hover:text-neutral-300"
      } ${className}`}
    >
      {copied ? (
        <span className="flex items-center gap-1">
          <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
            <path d="M2.5 5.5L4.5 7.5L8.5 3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Copied!
        </span>
      ) : (
        <span className="flex items-center gap-1">
          <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
            <rect x="2.5" y="3.5" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="0.9" />
            <path d="M1.5 6.5V2.5a1 1 0 011-1h4" stroke="currentColor" strokeWidth="0.9" strokeLinecap="round" />
          </svg>
          {label}
        </span>
      )}
    </button>
  );
}
