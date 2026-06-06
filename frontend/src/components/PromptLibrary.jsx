import { useState, useEffect, useMemo } from "react";
import { MODES } from "../constants/modes";
import { PLATFORMS } from "../constants/platforms";
import PlatformTags from "./PlatformTags";
import CopyButton from "./CopyButton";
import libraryData from "../data/library-examples.json";

const BUILTIN = libraryData.examples || [];

function parseJsonField(val, fallback = []) {
  if (!val) return fallback;
  if (Array.isArray(val)) return val;
  try { return JSON.parse(val); } catch { return fallback; }
}

function ModeBadge({ mode }) {
  const m = MODES.find((x) => x.id === mode);
  if (!m) return null;
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-semibold backdrop-blur-sm"
      style={{
        background: m.color + "30",
        color: m.color,
        border: `1px solid ${m.color}44`,
      }}
    >
      {m.icon} {m.pill}
    </span>
  );
}

function GalleryCard({ item, isOpen, onToggle, onSelect }) {
  const platforms = item.platforms || [];
  const hasImage = !!item.imageUrl;

  return (
    <div className="group rounded-2xl border border-border bg-surface overflow-hidden transition-all duration-200 hover:border-neutral-700/60 hover:shadow-lg hover:shadow-violet-900/5">
      {/* Image area */}
      <button
        onClick={onToggle}
        className="w-full text-left relative block overflow-hidden"
      >
        <div className="aspect-[4/3] bg-surface-100 overflow-hidden">
          {hasImage ? (
            <img
              src={item.imageUrl}
              alt={item.name || "Prompt output"}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              loading="lazy"
              onError={(e) => {
                e.target.style.display = "none";
                e.target.nextSibling.style.display = "flex";
              }}
            />
          ) : null}
          <div className={`${hasImage ? "hidden" : "flex"} w-full h-full items-center justify-center text-3xl bg-gradient-to-br from-surface-100 to-surface-200`}>
            {MODES.find((m) => m.id === item.mode)?.icon || "🎨"}
          </div>
        </div>

        {/* Overlays */}
        <div className="absolute top-2 left-2 flex gap-1.5">
          <ModeBadge mode={item.mode} />
        </div>
        {item.example && (
          <div className="absolute top-2 right-2">
            <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-amber-950/80 text-amber-400 border border-amber-800/40 font-semibold backdrop-blur-sm">
              example
            </span>
          </div>
        )}
      </button>

      {/* Info area */}
      <div className="px-3 pb-3 pt-2.5 space-y-1.5">
        <button onClick={onToggle} className="w-full text-left">
          <h3 className="text-xs font-semibold text-neutral-200 truncate leading-relaxed">
            {item.name || "Untitled"}
          </h3>
          <p className="text-[11px] text-neutral-500 leading-relaxed line-clamp-2 mt-0.5">
            {item.enhanced_prompt || item.raw_prompt || ""}
          </p>
        </button>

        <div className="flex items-center gap-1.5 pt-1">
          <PlatformTags platforms={platforms} size="xs" />
        </div>

        {/* Expandable detail */}
        {isOpen && (
          <div className="pt-3 mt-1.5 border-t border-border space-y-3 animate-slide-up">
            {item.raw_prompt && (
              <div>
                <p className="text-[9px] text-neutral-600 uppercase tracking-widest font-semibold mb-1">Input</p>
                <p className="text-xs text-neutral-400 leading-relaxed bg-surface-100 rounded-xl px-3 py-2 border border-border/50">{item.raw_prompt}</p>
              </div>
            )}
            <div>
              <p className="text-[9px] text-violet-400 uppercase tracking-widest font-semibold mb-1">Enhanced prompt</p>
              <p className="text-xs text-neutral-200 leading-relaxed whitespace-pre-wrap bg-surface-100 rounded-xl px-3 py-2 border border-border/50">{item.enhanced_prompt}</p>
            </div>
            {item.negative_prompt && (
              <div>
                <p className="text-[9px] text-neutral-600 uppercase tracking-widest font-semibold mb-1">Negative prompt</p>
                <p className="text-xs text-neutral-400 whitespace-pre-wrap bg-surface-100 rounded-xl px-3 py-2 border border-border/50">{item.negative_prompt}</p>
              </div>
            )}
            {platforms.length > 0 && (
              <div>
                <p className="text-[9px] text-neutral-600 uppercase tracking-widest font-semibold mb-1.5">Best for</p>
                <PlatformTags platforms={platforms} />
              </div>
            )}
            {item.sourceUrl && (
              <div>
                <a
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[10px] text-neutral-500 hover:text-neutral-300 transition-colors underline underline-offset-2"
                >
                  View source gallery →
                </a>
              </div>
            )}
            <div className="flex flex-wrap gap-1.5 pt-1">
              <CopyButton text={item.enhanced_prompt || item.raw_prompt || ""} label="Copy prompt" />
              {item.negative_prompt && <CopyButton text={item.negative_prompt} label="Copy negative" />}
              <button
                onClick={() => onSelect?.(item)}
                className="px-2.5 py-1 rounded-lg text-[11px] text-neutral-500 border border-border hover:bg-surface-100 hover:text-neutral-300 transition-all duration-150"
              >
                Load in chat
              </button>
            </div>
          </div>
        )}

        {/* Expand indicator */}
        {!isOpen && (
          <button
            onClick={onToggle}
            className="w-full text-center text-[10px] text-neutral-600 hover:text-neutral-400 pt-1 transition-colors"
          >
            Show details ▾
          </button>
        )}
      </div>
    </div>
  );
}

function FilterButton({ label, active, onClick, color }) {
  const base = "px-2 py-1 rounded-lg text-[10px] border transition-all duration-150 font-medium";
  if (color) {
    return (
      <button
        onClick={onClick}
        className={`${base}`}
        style={{
          borderColor: active ? color + "66" : color + "33",
          background: active ? color + "18" : "transparent",
          color: active ? color : color + "aa",
          opacity: active ? 1 : 0.6,
        }}
      >
        {label}
      </button>
    );
  }
  return (
    <button
      onClick={onClick}
      className={`${base} ${
        active
          ? "bg-surface-200 text-neutral-200 border-neutral-700"
          : "text-neutral-500 border-border"
      }`}
    >
      {label}
    </button>
  );
}

export default function PromptLibrary({ onSelect }) {
  const [tab, setTab] = useState("examples");
  const [savedItems, setSavedItems] = useState([]);
  const [query, setQuery] = useState("");
  const [modeFilter, setModeFilter] = useState("");
  const [platformFilter, setPlatformFilter] = useState("");
  const [expanded, setExpanded] = useState(null);
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 24;

  useEffect(() => {
    const params = new URLSearchParams({ q: query, limit: "100" });
    if (modeFilter) params.set("mode", modeFilter);
    if (platformFilter) params.set("platform", platformFilter);
    fetch(`/api/library/search?${params}`)
      .then((r) => r.json())
      .then(setSavedItems)
      .catch(() => setSavedItems([]));
  }, [query, modeFilter, platformFilter]);

  const filteredExamples = useMemo(() => {
    let list = BUILTIN;
    if (modeFilter) list = list.filter((e) => e.mode === modeFilter);
    if (platformFilter) list = list.filter((e) => e.platforms?.includes(platformFilter));
    if (query) {
      const q = query.toLowerCase();
      list = list.filter(
        (e) =>
          e.name?.toLowerCase().includes(q) ||
          e.raw_prompt?.toLowerCase().includes(q) ||
          e.enhanced_prompt?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [query, modeFilter, platformFilter]);

  const saved = useMemo(
    () =>
      savedItems.map((item) => ({
        ...item,
        platforms: parseJsonField(item.platforms),
        added_elements: parseJsonField(item.added_elements),
      })),
    [savedItems]
  );

  const items = tab === "examples" ? filteredExamples : saved;
  const paged = items.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.ceil(items.length / PAGE_SIZE);

  useEffect(() => setPage(0), [query, modeFilter, platformFilter, tab]);

  return (
    <div className="w-full h-full flex flex-col bg-surface min-h-0">
      {/* Header / Filters */}
      <div className="p-4 border-b border-border space-y-3 flex-shrink-0 bg-surface/80 backdrop-blur-sm z-10">
        {/* Tabs */}
        <div className="flex gap-1 p-0.5 bg-surface-100 border border-border rounded-xl w-fit">
          <button
            onClick={() => setTab("examples")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 ${
              tab === "examples" ? "bg-violet-600 text-white shadow-sm" : "text-neutral-500 hover:text-neutral-300"
            }`}
          >
            Gallery ({BUILTIN.length})
          </button>
          <button
            onClick={() => setTab("saved")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 ${
              tab === "saved" ? "bg-violet-600 text-white shadow-sm" : "text-neutral-500 hover:text-neutral-300"
            }`}
          >
            My saves ({saved.length})
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-600 pointer-events-none">
            <circle cx="6.5" cy="6.5" r="4.5" stroke="currentColor" strokeWidth="1.2" />
            <path d="M10 10l3 3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search prompts by name, content, or platform…"
            className="w-full bg-surface-100 border border-border rounded-xl pl-9 pr-3 py-2 text-sm text-neutral-200 placeholder-neutral-600 outline-none focus:border-neutral-700 transition-all duration-150"
          />
        </div>

        {/* Mode filters */}
        <div className="flex gap-1.5 flex-wrap">
          <FilterButton label="All modes" active={!modeFilter} onClick={() => setModeFilter("")} />
          {MODES.map((m) => (
            <FilterButton
              key={m.id}
              label={`${m.icon} ${m.pill}`}
              active={modeFilter === m.id}
              onClick={() => setModeFilter(modeFilter === m.id ? "" : m.id)}
            />
          ))}
        </div>

        {/* Platform filters */}
        <div className="flex gap-1 flex-wrap max-h-16 overflow-y-auto scrollbar-hide">
          <FilterButton label="All platforms" active={!platformFilter} onClick={() => setPlatformFilter("")} />
          {PLATFORMS.map((p) => (
            <FilterButton
              key={p.id}
              label={p.name}
              active={platformFilter === p.id}
              onClick={() => setPlatformFilter(platformFilter === p.id ? "" : p.id)}
              color={p.color}
            />
          ))}
        </div>

        {/* Results count */}
        <div className="text-[10px] text-neutral-600 font-medium">
          {items.length} result{items.length !== 1 ? "s" : ""}
          {modeFilter && ` in ${MODES.find((m) => m.id === modeFilter)?.label || modeFilter}`}
          {platformFilter && ` for ${platformFilter}`}
        </div>
      </div>

      {/* Gallery grid */}
      <div className="flex-1 overflow-y-auto p-3 min-h-0 scrollbar-hide">
        {paged.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {paged.map((item) => (
              <GalleryCard
                key={item.id || item.name}
                item={item}
                isOpen={expanded === (item.id || item.name)}
                onToggle={() => setExpanded(expanded === (item.id || item.name) ? null : item.id || item.name)}
                onSelect={onSelect}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full min-h-[200px] text-center">
            <div className="text-3xl mb-3 opacity-40">📭</div>
            <p className="text-xs text-neutral-600">
              {tab === "saved" ? "No saved prompts yet — enhance and save from chat." : "No prompts match your filters."}
            </p>
            {(modeFilter || platformFilter || query) && (
              <button
                onClick={() => { setModeFilter(""); setPlatformFilter(""); setQuery(""); }}
                className="mt-2 text-[11px] text-violet-400 hover:text-violet-300 transition-colors underline underline-offset-2"
              >
                Clear all filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 p-3 border-t border-border flex-shrink-0 bg-surface/80 backdrop-blur-sm">
          <button
            disabled={page === 0}
            onClick={() => setPage((p) => p - 1)}
            className="px-3 py-1 text-xs rounded-xl border border-border disabled:opacity-40 hover:bg-surface-100 transition-all duration-150"
          >
            ← Prev
          </button>
          <span className="text-xs text-neutral-500 font-medium tabular-nums">
            {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, items.length)} of {items.length}
          </span>
          <button
            disabled={page >= totalPages - 1}
            onClick={() => setPage((p) => p + 1)}
            className="px-3 py-1 text-xs rounded-xl border border-border disabled:opacity-40 hover:bg-surface-100 transition-all duration-150"
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}
