function SourceCard({ source, index }) {
  const domain = source.url ? new URL(source.url).hostname.replace("www.", "") : source.source || "Web";
  return (
    <a
      href={source.url}
      target="_blank"
      rel="noopener noreferrer"
      className="source-card flex items-start gap-2.5 p-2.5 rounded-xl border border-border bg-surface-50 hover:bg-surface-100 transition-all duration-150 group cursor-pointer"
    >
      <span className="w-5 h-5 rounded-md bg-violet-950/60 text-violet-400 text-[10px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
        {index}
      </span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 mb-0.5">
          {source.thumbnail && (
            <img src={source.thumbnail} alt="" className="w-3.5 h-3.5 rounded flex-shrink-0 object-cover" />
          )}
          <span className="text-[10px] text-neutral-500 truncate">{domain}</span>
        </div>
        <p className="text-xs text-neutral-300 leading-snug line-clamp-2 group-hover:text-neutral-200 transition-colors duration-150">
          {source.title}
        </p>
        {source.snippet && (
          <p className="text-[11px] text-neutral-500 leading-snug mt-0.5 line-clamp-2">{source.snippet}</p>
        )}
      </div>
    </a>
  );
}

export default function SourcesPanel({ sources, className = "" }) {
  if (!sources?.length) return null;
  return (
    <div className={`pt-3 border-t border-border ${className}`}>
      <p className="text-[10px] font-semibold text-neutral-500 uppercase tracking-widest mb-2 flex items-center gap-1.5">
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
          <circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="0.8" />
          <path d="M6 3.5v3M6 8v.5" stroke="currentColor" strokeWidth="0.8" strokeLinecap="round" />
        </svg>
        Sources
      </p>
      <div className="grid grid-cols-2 gap-1.5">
        {sources.map((src, i) => (
          <SourceCard key={i} source={src} index={i + 1} />
        ))}
      </div>
    </div>
  );
}
