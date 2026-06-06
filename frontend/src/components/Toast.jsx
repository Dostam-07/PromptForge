import { useState, useEffect } from "react";

export default function Toast({ message, type = "warning", onClose, duration = 4000 }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      onClose?.();
    }, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  if (!visible) return null;

  const colors = {
    warning: "border-amber-800/50 bg-amber-950/80 text-amber-200",
    error: "border-red-800/50 bg-red-950/80 text-red-200",
    success: "border-emerald-800/50 bg-emerald-950/80 text-emerald-200",
    info: "border-blue-800/50 bg-blue-950/80 text-blue-200",
  };

  return (
    <div
      className={`fixed bottom-22 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl border text-xs shadow-2xl backdrop-blur-md animate-slide-up ${colors[type] || colors.warning}`}
    >
      <div className="flex items-center gap-2.5">
        <span>{message}</span>
        <button
          onClick={() => {
            setVisible(false);
            onClose?.();
          }}
          className="opacity-50 hover:opacity-100 ml-1 transition-opacity"
        >
          ×
        </button>
      </div>
    </div>
  );
}
