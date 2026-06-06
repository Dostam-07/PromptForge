import { useEffect, useRef, useState, useCallback } from "react";
import { MODES, BRAINSTORM_MODE, PROMPT_REFINEMENTS } from "../constants/modes";
import PlatformTags from "./PlatformTags";
import CopyButton from "./CopyButton";
import SourcesPanel from "./SourcesPanel";
import VariantPicker from "./VariantPicker";

function wordDiff(oldText, newText) {
  const oldWords = oldText.split(/(\s+)/);
  const newWords = newText.split(/(\s+)/);
  const m = oldWords.length;
  const n = newWords.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (oldWords[i - 1] === newWords[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }
  const result = [];
  let i = m, j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && oldWords[i - 1] === newWords[j - 1]) {
      result.unshift({ type: "same", value: oldWords[i - 1] });
      i--; j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      result.unshift({ type: "add", value: newWords[j - 1] });
      j--;
    } else {
      result.unshift({ type: "remove", value: oldWords[i - 1] });
      i--;
    }
  }
  return result;
}

function EmptyState({ mode, brainstormMode, onSuggestion }) {
  const current = mode ? MODES.find((m) => m.id === mode) : null;
  const isBrainstorm = brainstormMode === true;

  const brainstormStarters = [
    "I want to create something cinematic…",
    "Help me plan a coding project…",
    "I have an app idea I want to explore…",
    "What would be a good concept for…",
  ];

  if (isBrainstorm) {
    return (
      <div className="flex flex-col items-center justify-center gap-5 p-8 h-full animate-fadeIn">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-900/40 to-amber-950/40 border border-amber-800/30 flex items-center justify-center text-3xl shadow-glow-emerald">
          🧠
        </div>
        <div className="text-center max-w-md space-y-2">
          <h2 className="text-lg font-semibold text-amber-200/90">Brainstorm mode</h2>
          <p className="text-sm text-neutral-500 leading-relaxed">
            Let's explore your idea together. Tell me what you're thinking about
            and I'll ask questions to help clarify your vision. When you're ready,
            type <span className="text-amber-400">/image</span>,{" "}
            <span className="text-amber-400">/code</span>, or another mode to
            generate a production prompt.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 justify-center">
          {brainstormStarters.map((s, i) => (
            <button
              key={i}
              onClick={() => onSuggestion?.(s, null)}
              className="px-3 py-1.5 rounded-full text-xs text-neutral-400 border border-amber-900/40 bg-surface-100 hover:bg-amber-950/50 hover:text-amber-300 transition-all duration-150"
            >
              {s}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 justify-center">
          {[
            { label: "/image → Generate prompt", mode: "image" },
            { label: "/code → Generate prompt", mode: "code" },
            { label: "/video → Generate prompt", mode: "video" },
            { label: "/project → Generate prompt", mode: "project" },
          ].map((s) => (
            <button
              key={s.mode}
              onClick={() => onSuggestion?.("", s.mode)}
              className="px-3 py-1 rounded-md text-[11px] text-neutral-500 border border-border bg-surface/50 hover:bg-surface-100 hover:text-neutral-300 transition-all duration-150"
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (!current) {
    return (
      <div className="flex flex-col items-center justify-center gap-5 p-8 h-full animate-fadeIn">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-neutral-800 to-neutral-900 border border-border flex items-center justify-center text-3xl shadow-glow">
          💬
        </div>
        <div className="text-center max-w-md space-y-2">
          <h2 className="text-lg font-semibold text-neutral-200">How can I help?</h2>
          <p className="text-sm text-neutral-500 leading-relaxed">
            Just chat — no mode selected. Use{" "}
            <span className="text-neutral-400">/image</span>,{" "}
            <span className="text-neutral-400">/code</span>, or pick a mode from
            the sidebar when you want to craft a prompt. Or try{" "}
            <span className="text-amber-400">/brainstorm</span> to explore ideas.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 justify-center">
          {[
            { label: "/brainstorm", mode: "brainstorm" },
            { label: "/image", mode: "image" },
            { label: "/code", mode: "code" },
            { label: "/video", mode: "video" },
          ].map((s) => (
            <button
              key={s.mode}
              onClick={() => onSuggestion?.("", s.mode)}
              className="px-3 py-1.5 rounded-full text-xs text-neutral-500 border border-border bg-surface-100 hover:bg-surface-200 hover:text-neutral-300 transition-all duration-150"
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center gap-5 p-8 h-full animate-fadeIn">
      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-neutral-800 to-neutral-900 border border-border flex items-center justify-center text-3xl">
        {current?.icon || "💬"}
      </div>
      <div className="text-center max-w-md space-y-2">
        <h2 className="text-lg font-semibold text-neutral-200">
          {current ? `${current.label} mode` : "How can I help?"}
        </h2>
        <p className="text-sm text-neutral-500 leading-relaxed">
          {current ? (
            <>
              Chat about your idea, then click{" "}
              <span className="text-violet-400">✦ Prompt it</span> to generate a
              production prompt.
            </>
          ) : (
            <>
              Just chat — no mode selected. Use{" "}
              <span className="text-neutral-400">/image</span>,{" "}
              <span className="text-neutral-400">/code</span>, or pick a mode
              from the sidebar when you want to craft a prompt.
            </>
          )}
        </p>
      </div>
      {!mode && (
        <div className="flex flex-wrap gap-2 justify-center">
          {[
            { label: "/image", mode: "image" },
            { label: "/code", mode: "code" },
            { label: "/video", mode: "video" },
            { label: "/project", mode: "project" },
          ].map((s) => (
            <button
              key={s.mode}
              onClick={() => onSuggestion?.("", s.mode)}
              className="px-3 py-1.5 rounded-full text-xs text-neutral-500 border border-border bg-surface-100 hover:bg-surface-200 hover:text-neutral-300 transition-all duration-150"
            >
              {s.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ClarifyQuestions({ questions, onSubmit }) {
  const [answers, setAnswers] = useState({});
  const allAnswered = questions.every((_, i) => (answers[i] || "").trim().length > 0);

  const handleSubmit = () => {
    const qaPairs = questions.map((q, i) => ({
      question: q,
      answer: answers[i] || "",
    }));
    onSubmit(qaPairs);
  };

  return (
    <div className="bg-gradient-to-br from-surface-100 to-surface border border-amber-800/30 rounded-2xl p-5 space-y-4 animate-slide-up">
      <div className="flex items-center gap-2.5">
        <span className="w-7 h-7 rounded-lg bg-amber-900/30 border border-amber-700/30 flex items-center justify-center text-sm">🔍</span>
        <div>
          <span className="text-[11px] font-semibold text-amber-400 uppercase tracking-widest">Let's refine your prompt</span>
          <p className="text-xs text-neutral-500 mt-0.5">A few quick questions will help me craft the perfect prompt for you.</p>
        </div>
      </div>
      {questions.map((q, i) => (
        <div key={i} className="space-y-1.5">
          <label className="text-xs text-neutral-300 font-medium block">{i + 1}. {q}</label>
          <input
            value={answers[i] || ""}
            onChange={(e) => setAnswers((prev) => ({ ...prev, [i]: e.target.value }))}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && i < questions.length - 1) {
                e.preventDefault();
                const nextInput = e.target.closest(".clarify-group")?.querySelectorAll("input")[i + 1];
                nextInput?.focus();
              }
              if (e.key === "Enter" && i === questions.length - 1 && allAnswered) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder="Your answer…"
            className="w-full bg-surface bg-border/50 border border-border rounded-xl px-3 py-2 text-sm text-neutral-200 placeholder-neutral-600 outline-none focus:border-amber-700 transition-all duration-150"
            autoFocus={i === 0}
          />
        </div>
      ))}
      <button
        onClick={handleSubmit}
        disabled={!allAnswered}
        className="w-full mt-1 px-4 py-2.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed shadow-lg shadow-amber-900/20"
      >
        ✦ Generate prompt
      </button>
    </div>
  );
}

function UserMessage({ content }) {
  return (
    <div className="flex justify-end gap-2.5 animate-fadeIn">
      <div className="max-w-[90%] sm:max-w-[78%] px-4 py-2.5 rounded-2xl rounded-br-sm bg-gradient-to-br from-violet-600/20 to-violet-700/10 border border-violet-700/30 text-sm text-neutral-100 leading-relaxed whitespace-pre-wrap shadow-sm">
        {content}
      </div>
      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-500 to-violet-700 flex items-center justify-center text-xs font-semibold text-white flex-shrink-0 mt-1 shadow-sm">
        U
      </div>
    </div>
  );
}

function DiffPanel({ oldText, newText, onClose }) {
  const [expanded, setExpanded] = useState(false);
  if (!expanded) {
    return (
      <button
        onClick={() => setExpanded(true)}
        className="text-[10px] text-neutral-500 hover:text-neutral-300 border border-border px-2 py-1 rounded-lg transition-all duration-150"
      >
        Compare with previous
      </button>
    );
  }

  const diff = wordDiff(oldText, newText);
  return (
    <div className="mt-3 border border-border rounded-xl overflow-hidden animate-slide-up">
      <div className="flex items-center justify-between px-3 py-2 bg-surface-200 border-b border-border">
        <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-widest">Diff</span>
        <button onClick={onClose || (() => setExpanded(false))} className="text-[10px] text-neutral-500 hover:text-neutral-300">
          Close
        </button>
      </div>
      <div className="px-3 py-2 max-h-48 overflow-y-auto scrollbar-hide text-xs leading-relaxed">
        {diff.map((part, i) => {
          if (part.type === "same") return <span key={i} className="text-neutral-400">{part.value}</span>;
          if (part.type === "add") return <span key={i} className="text-emerald-400 bg-emerald-950/40 rounded px-0.5">{part.value}</span>;
          return <span key={i} className="text-rose-400 bg-rose-950/40 rounded px-0.5 line-through">{part.value}</span>;
        })}
      </div>
    </div>
  );
}

function AssistantMessage({ content, enhanced, isBrainstorm, sources, onSave, mode, onEnhanceWith, onPlatformClick, enhancedVersion, prevEnhancedPrompt }) {
  const currentMode = mode ? MODES.find((m) => m.id === mode) : null;
  const containerRef = useRef(null);

  const handleCitationClick = useCallback((e) => {
    const sup = e.target.closest(".citation-marker");
    if (!sup) return;
    const idx = parseInt(sup.dataset.index, 10);
    if (!idx || !sources?.length) return;
    const cards = containerRef.current?.querySelectorAll(".source-card");
    if (cards?.[idx - 1]) cards[idx - 1].scrollIntoView({ behavior: "smooth", block: "center" });
  }, [sources]);

  return (
    <div ref={containerRef} className="flex gap-2.5 animate-slide-up">
      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-neutral-100 to-neutral-300 flex items-center justify-center text-xs font-bold text-black flex-shrink-0 mt-1 shadow-sm">
        P
      </div>
      <div className="flex-1 min-w-0 space-y-3">
        <div onClick={handleCitationClick}
          className="px-4 py-2.5 rounded-2xl rounded-bl-sm bg-surface-100 border border-border text-sm text-neutral-300 leading-relaxed [&_.citation-marker]:text-violet-400 [&_.citation-marker]:font-semibold [&_.citation-marker]:text-[10px] [&_.citation-marker]:align-super [&_.citation-marker]:cursor-pointer [&_.citation-marker]:hover:text-violet-300 [&_.citation-marker]:transition-colors [&_.citation-marker]:duration-150"
          dangerouslySetInnerHTML={{ __html: simpleMarkdown(content, sources) }}
        />
        {sources?.length > 0 && <SourcesPanel sources={sources} />}

        {enhanced && (
          <div className="bg-gradient-to-br from-surface-100 to-surface border border-violet-800/30 rounded-2xl overflow-hidden animate-slide-up">
            {/* Header */}
            <div className="px-4 py-3 border-b border-border flex items-center gap-2.5">
              {currentMode && (
                <span
                  className="text-[10px] px-2 py-0.5 rounded-lg flex items-center gap-1 font-semibold"
                  style={{
                    background: currentMode.color + "18",
                    color: currentMode.color,
                    border: `1px solid ${currentMode.color}33`,
                  }}
                >
                  {currentMode.icon} {currentMode.label}
                </span>
              )}
              <span className="text-[10px] font-semibold text-violet-400 uppercase tracking-widest">✦ Enhanced prompt</span>
              {enhancedVersion > 0 && (
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-500 font-mono ml-auto">
                  v{enhancedVersion}
                </span>
              )}
            </div>

            {/* Body */}
            <div className="px-4 py-3 space-y-3">
              <p className="text-sm text-neutral-200 leading-relaxed whitespace-pre-wrap">{enhanced.prompt}</p>

              {enhanced.negative_prompt && (
                <div className="pt-3 border-t border-border">
                  <div className="text-[10px] font-semibold text-neutral-500 uppercase tracking-widest mb-1.5">Negative prompt</div>
                  <p className="text-xs text-neutral-400 leading-relaxed">{enhanced.negative_prompt}</p>
                </div>
              )}

              {enhanced.added_elements?.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {enhanced.added_elements.map((el) => (
                    <button
                      key={el}
                      onClick={() => onEnhanceWith?.(`Add thorough detail for: ${el}`)}
                      className="px-2.5 py-0.5 rounded-lg text-[11px] bg-emerald-950/60 text-emerald-400 border border-emerald-900/50 hover:bg-emerald-900/80 hover:text-emerald-300 cursor-pointer transition-all duration-150"
                    >
                      + {el}
                    </button>
                  ))}
                </div>
              )}

              {/* Refinement chips */}
              <div className="flex flex-wrap gap-1.5 pt-3 border-t border-border items-center">
                <span className="text-[9px] font-semibold text-neutral-600 uppercase tracking-widest mr-1">Refine</span>
                {PROMPT_REFINEMENTS.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => onEnhanceWith?.(r.description)}
                    className="px-2.5 py-0.5 rounded-lg text-[11px] bg-violet-950/40 text-violet-400 border border-violet-900/40 hover:bg-violet-900/60 hover:text-violet-300 cursor-pointer transition-all duration-150"
                    title={r.description}
                  >
                    + {r.label}
                  </button>
                ))}
              </div>

              {enhanced.platforms?.length > 0 && (
                <div className="pt-3 border-t border-border">
                  <p className="text-[10px] font-semibold text-neutral-500 uppercase tracking-widest mb-1.5">Works best in</p>
                  <PlatformTags platforms={enhanced.platforms} onClick={onPlatformClick} />
                </div>
              )}

              {enhanced.notes && (
                <p className="text-xs text-neutral-500 italic">{enhanced.notes}</p>
              )}

              {prevEnhancedPrompt && enhanced.prompt !== prevEnhancedPrompt && (
                <div className="pt-3 border-t border-border">
                  <DiffPanel oldText={prevEnhancedPrompt} newText={enhanced.prompt} />
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="px-4 py-3 border-t border-border bg-surface/50 flex flex-wrap gap-1.5">
              <CopyButton text={enhanced.prompt} label="Copy prompt" />
              {enhanced.negative_prompt && <CopyButton text={enhanced.negative_prompt} label="Copy negative" />}
              {onSave && (
                <button
                  onClick={() => onSave(enhanced)}
                  className="px-2.5 py-1 rounded-lg text-[11px] text-neutral-500 border border-border hover:bg-surface-100 hover:text-neutral-300 transition-all duration-150"
                >
                  Save to library
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function escHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function simpleMarkdown(text, sources) {
  if (!text) return "";
  let html = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/(?<!\w)\[(\d+)\](?!\w)/g, (m, idx) => {
      const src = sources?.[parseInt(idx) - 1];
      if (src) {
        const label = escHtml(src.title || "");
        const domain = escHtml(src.url ? new URL(src.url).hostname.replace("www.", "") : "");
        return `<sup class="citation-marker" data-index="${idx}">[${idx}]<span class="citation-tooltip">${label} — <span class="citation-domain">${domain}</span></span></sup>`;
      }
      return `<sup class="citation-marker" data-index="${idx}">[${idx}]</sup>`;
    })
    .replace(/^#### (.+)$/gm, "<h4>$1</h4>")
    .replace(/^### (.+)$/gm, "<h3>$1</h3>")
    .replace(/^## (.+)$/gm, "<h2>$1</h2>")
    .replace(/^# (.+)$/gm, "<h1>$1</h1>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/^- (.+)$/gm, "<li>$1</li>")
    .replace(/(<li>.*<\/li>\n?)+/g, (m) => `<ul>${m.replace(/\n$/, "")}</ul>`)
    .replace(/^(\d+)\. (.+)$/gm, "<li>$2</li>")
    .replace(/\n{2,}/g, "</p><p>")
    .replace(/\n/g, "<br>");
  html = html.replace(/^<p>/, "").replace(/<\/p>$/, "");
  return `<p>${html}</p>`;
}

function downloadMd(text, filename = "PRD.md") {
  const blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

function downloadDocx(text, filename = "PRD.docx") {
  const html = simpleMarkdown(text);
  const styled = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/1999/xhtml">
<head><meta charset="utf-8"><title>PRD</title>
<style>body{font-family:Calibri,Arial,sans-serif;font-size:12pt;color:#222;line-height:1.5;max-width:800px;margin:40px auto;padding:0 20px}
h1{font-size:22pt;color:#10b981;border-bottom:2px solid #10b981;padding-bottom:6px}
h2{font-size:16pt;color:#059669;margin-top:24px}
h3{font-size:13pt;color:#047857;margin-top:18px}
h4{font-size:11pt;color:#065f46;margin-top:14px}
p{margin:10px 0}ul{padding-left:24px}li{margin:4px 0}
strong{color:#000}em{color:#444}</style></head>
<body>${html}</body></html>`;
  const blob = new Blob([styled], { type: "application/msword;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

function downloadPdf(text, filename = "PRD.pdf") {
  const html = simpleMarkdown(text);
  const win = window.open("", "_blank");
  if (!win) return;
  win.document.write(`<!DOCTYPE html>
<html><head><title>PRD</title>
<style>body{font-family:Calibri,Arial,sans-serif;font-size:12pt;color:#222;line-height:1.5;max-width:800px;margin:40px auto;padding:0 20px}
h1{font-size:22pt;color:#10b981;border-bottom:2px solid #10b981;padding-bottom:6px}
h2{font-size:16pt;color:#059669;margin-top:24px}
h3{font-size:13pt;color:#047857;margin-top:18px}
h4{font-size:11pt;color:#065f46;margin-top:14px}
p{margin:10px 0}ul{padding-left:24px}li{margin:4px 0}
strong{color:#000}em{color:#444}
@media print{body{margin:0.5in}}@page{margin:0.5in}</style></head>
<body>${html}<script>window.onload=function(){window.print();}<\/script></body></html>`);
  win.document.close();
}

function DownloadButton({ text, format, label, icon }) {
  const handlers = { md: downloadMd, docx: downloadDocx, pdf: downloadPdf };
  return (
    <button
      onClick={() => handlers[format]?.(text)}
      title={`Download as ${label}`}
      className="px-2 py-1 rounded-lg text-[11px] border border-border text-neutral-500 hover:bg-surface-100 hover:text-neutral-300 transition-all duration-150 flex items-center gap-1"
    >
      {icon}
      {label}
    </button>
  );
}

function PRDMessage({ content, prdContent }) {
  const display = prdContent || content || "";
  const ready = !!(prdContent || content);
  return (
    <div className="flex gap-2.5 animate-fadeIn">
      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-neutral-100 to-neutral-300 flex items-center justify-center text-xs font-bold text-black flex-shrink-0 mt-1 shadow-sm">P</div>
      <div className="flex-1 min-w-0">
        <div className="rounded-2xl bg-gradient-to-br from-surface-100 to-surface border border-emerald-800/30 overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-3 border-b border-border">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="1.5" y="2.5" width="13" height="11" rx="2" stroke="#34d399" strokeWidth="1.2" />
              <path d="M5 6.5L8 9.5L11 6.5" stroke="#34d399" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="text-sm font-semibold text-emerald-400">Product Requirements Document</span>
            {!ready && (
              <div className="flex gap-1 ml-auto">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </div>
            )}
            {ready && (
              <div className="flex gap-1.5 ml-auto">
                <DownloadButton text={display} format="md" label="MD" icon={
                  <svg width="11" height="11" viewBox="0 0 16 16" fill="none"><path d="M2 12V4l4 4 4-4v8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                } />
                <DownloadButton text={display} format="pdf" label="PDF" icon={
                  <svg width="11" height="11" viewBox="0 0 16 16" fill="none"><rect x="1.5" y="2.5" width="13" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.2"/><path d="M5 6.5h6M5 8.5h4M5 10.5h5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round"/></svg>
                } />
                <DownloadButton text={display} format="docx" label="DOCX" icon={
                  <svg width="11" height="11" viewBox="0 0 16 16" fill="none"><path d="M3 1.5h6l4 4v9a1 1 0 01-1 1H3a1 1 0 01-1-1v-12a1 1 0 011-1z" stroke="currentColor" strokeWidth="1.1"/><path d="M9 1.5v4h4" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round"/></svg>
                } />
              </div>
            )}
          </div>
          <div className="px-4 py-3">
            <div
              className="text-sm text-neutral-300 leading-relaxed [&_h2]:text-emerald-300 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:mt-5 [&_h2]:mb-2 [&_h3]:text-emerald-200 [&_h3]:text-sm [&_h3]:font-medium [&_h3]:mt-4 [&_h3]:mb-1.5 [&_h4]:text-emerald-100 [&_h4]:text-xs [&_h4]:font-medium [&_h4]:mt-3 [&_h4]:mb-1 [&_ul]:list-disc [&_ul]:pl-4 [&_ul]:space-y-0.5 [&_li]:text-neutral-400 [&_li]:text-sm [&_strong]:text-neutral-100 [&_em]:text-neutral-300"
              dangerouslySetInnerHTML={{ __html: simpleMarkdown(display) }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function StreamingEnhancedMessage({ content }) {
  return (
    <div className="flex gap-2.5 animate-fadeIn">
      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-neutral-100 to-neutral-300 flex items-center justify-center text-xs font-bold text-black flex-shrink-0 mt-1 shadow-sm">
        P
      </div>
      <div className="flex-1 min-w-0">
        <div className="bg-surface-100 border border-violet-800/30 rounded-2xl overflow-hidden">
          <div className="px-4 py-2 border-b border-border flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-pulse" />
            <span className="text-[10px] font-semibold text-violet-400 uppercase tracking-widest">✦ Generating enhanced prompt</span>
          </div>
          <div className="px-4 py-3 max-h-64 overflow-y-auto scrollbar-hide">
            <pre className="text-xs text-neutral-400 leading-relaxed font-mono whitespace-pre-wrap">{content || " "}</pre>
          </div>
        </div>
      </div>
    </div>
  );
}

function ThinkingMessage() {
  return (
    <div className="flex gap-2.5 animate-fadeIn">
      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-neutral-100 to-neutral-300 flex items-center justify-center text-xs font-bold text-black flex-shrink-0 mt-1 shadow-sm">
        P
      </div>
      <div className="flex items-center gap-2.5 py-2">
        <div className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-neutral-600 animate-bounce"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
        <span className="text-xs text-neutral-500 font-medium">Thinking…</span>
      </div>
    </div>
  );
}

export default function ChatArea({ messages, mode, brainstormMode, loading, variantState, onVariantSelect, onSuggestion, onSave, onClarifyAnswer, onEnhanceWith, onPlatformClick }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  let enhancedCount = 0;
  let lastEnhancedPrompt = null;

  return (
    <main className="flex-1 min-h-0 overflow-y-auto scrollbar-hide">
      {messages.length === 0 && !variantState ? (
        <EmptyState mode={mode} brainstormMode={brainstormMode} onSuggestion={onSuggestion} />
      ) : (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-5">
          {messages.map((msg, i) => {
            if (msg.enhanced) {
              enhancedCount++;
              const prev = lastEnhancedPrompt;
              lastEnhancedPrompt = msg.enhanced?.prompt || "";
              return (
                <AssistantMessage
                  key={i}
                  content={msg.content}
                  enhanced={msg.enhanced}
                  isBrainstorm={msg.isBrainstorm}
                  sources={msg.sources}
                  mode={mode}
                  enhancedVersion={enhancedCount}
                  prevEnhancedPrompt={prev}
                  onSave={msg.enhanced ? onSave : undefined}
                  onEnhanceWith={onEnhanceWith}
                  onPlatformClick={onPlatformClick}
                />
              );
            }
            return msg.role === "user" ? (
              <UserMessage key={i} content={msg.content} />
            ) : msg.role === "thinking" ? (
              <ThinkingMessage key={i} />
            ) : msg.clarifyQuestions ? (
              <div className="flex gap-2.5 animate-fadeIn" key={i}>
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-neutral-100 to-neutral-300 flex items-center justify-center text-xs font-bold text-black flex-shrink-0 mt-1 shadow-sm">P</div>
                <div className="flex-1 min-w-0">
                  <div className="clarify-group">
                    {msg.content && (
                      <p className="text-sm text-neutral-400 leading-relaxed mb-3">{msg.content}</p>
                    )}
                    <ClarifyQuestions
                      questions={msg.clarifyQuestions}
                      onSubmit={(qaPairs) => onClarifyAnswer?.(qaPairs, msg.clarifyMeta)}
                    />
                  </div>
                </div>
              </div>
            ) : msg.isPrd ? (
              <PRDMessage key={i} content={msg.content} prdContent={msg.prdContent} />
            ) : msg.streamingEnhanced ? (
              <StreamingEnhancedMessage key={i} content={msg.content} />
            ) : (
              <AssistantMessage
                key={i}
                content={msg.content}
                enhanced={msg.enhanced}
                isBrainstorm={msg.isBrainstorm}
                sources={msg.sources}
                mode={mode}
                onSave={msg.enhanced ? onSave : undefined}
                onEnhanceWith={onEnhanceWith}
                onPlatformClick={onPlatformClick}
              />
            );
          })}

          {variantState && (
            <VariantPicker
              variants={variantState.results}
              loading={variantState.loading}
              onSelect={onVariantSelect}
            />
          )}

          <div ref={bottomRef} />
        </div>
      )}
    </main>
  );
}
