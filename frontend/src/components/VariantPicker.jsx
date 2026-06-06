export default function VariantPicker({ variants, loading, onSelect, onRegenerate, mode }) {
  if (loading) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-violet-400 uppercase tracking-widest">✦ Generating variants</span>
          <div className="flex gap-1">
            {[0, 1, 2].map((i) => (
              <span key={i} className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="bg-surface-100 border border-border rounded-2xl overflow-hidden animate-pulse">
              <div className="px-3 py-2 border-b border-border">
                <div className="h-3 w-16 bg-neutral-800 rounded" />
              </div>
              <div className="px-3 py-4 space-y-2">
                <div className="h-2 bg-neutral-800 rounded w-full" />
                <div className="h-2 bg-neutral-800 rounded w-5/6" />
                <div className="h-2 bg-neutral-800 rounded w-4/6" />
                <div className="h-2 bg-neutral-800 rounded w-3/4" />
                <div className="h-2 bg-neutral-800 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!variants?.length) return null;

  const tempLabels = { 0.4: "Precise", 0.7: "Balanced", 1.0: "Creative" };

  return (
    <div className="space-y-3 animate-fadeIn">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-violet-400 uppercase tracking-widest">✦ Pick a variant</span>
          <span className="text-[10px] text-neutral-500">3 versions at different temperatures</span>
        </div>
        {onRegenerate && (
          <button
            onClick={onRegenerate}
            className="text-[10px] text-neutral-500 hover:text-neutral-300 border border-border px-2 py-1 rounded-lg transition-all duration-150"
          >
            Regenerate
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {variants.map((v, i) => (
          <div
            key={i}
            className="bg-surface-100 border border-violet-800/30 rounded-2xl overflow-hidden flex flex-col hover:border-violet-700/50 transition-all duration-150 animate-slide-up"
            style={{ animationDelay: `${i * 0.1}s` }}
          >
            <div className="px-3 py-2 border-b border-border flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-violet-400 uppercase tracking-widest">
                <span className={`w-2 h-2 rounded-full ${v.temperature <= 0.4 ? 'bg-blue-500' : v.temperature <= 0.7 ? 'bg-amber-500' : 'bg-rose-500'}`} />
                {tempLabels[v.temperature] || `Temp ${v.temperature}`}
              </span>
              <span className="text-[9px] text-neutral-600">{v.temperature}</span>
            </div>
            <div className="px-3 py-2 flex-1 overflow-y-auto max-h-52 scrollbar-hide">
              <p className="text-xs text-neutral-300 leading-relaxed whitespace-pre-wrap">{v.content.prompt}</p>
            </div>
            <div className="px-3 py-2 border-t border-border mt-auto">
              <button
                onClick={() => onSelect(v)}
                className="w-full px-3 py-1.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-violet-600 to-violet-500 hover:from-violet-500 hover:to-violet-400 text-white transition-all duration-150 shadow-lg shadow-violet-900/20"
              >
                Select
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
