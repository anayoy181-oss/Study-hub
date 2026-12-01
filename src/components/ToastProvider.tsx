import React, { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, Sparkles, X } from 'lucide-react';

export type ToastKind = 'success' | 'error' | 'info' | 'xp';

interface ToastItem {
  id: number;
  message: string;
  kind: ToastKind;
  xpAmount?: number;
}

interface ToastContextValue {
  showToast: (message: string, kind?: ToastKind, xpAmount?: number) => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => {},
});

export const useToast = () => useContext(ToastContext);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [xpPopups, setXpPopups] = useState<Array<{ id: number; amount: number }>>([]);

  const showToast = useCallback((message: string, kind: ToastKind = 'info', xpAmount?: number) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, message, kind, xpAmount }]);
    if (xpAmount && xpAmount > 0) {
      setXpPopups((prev) => [...prev.slice(-2), { id, amount: xpAmount }]);
      setTimeout(() => {
        setXpPopups((prev) => prev.filter((p) => p.id !== id));
      }, 1700);
    }
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const removeToast = (id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      {/* Top Floating Toasts Stack */}
      <div
        className="fixed top-4 inset-x-0 z-[100] pointer-events-none flex flex-col items-center gap-2 px-4"
        dir="rtl"
        aria-live="polite"
      >
        {toasts.map((t) => {
          const palette =
            t.kind === 'success'
              ? 'bg-[#10B981] text-[#FDFCFF] border-emerald-400/40'
              : t.kind === 'error'
              ? 'bg-[#DC2626] text-[#FDFCFF] border-red-400/40'
              : t.kind === 'xp'
              ? 'bg-[#6D28D9] text-[#F5F3FF] border-[#A3E635]/50'
              : 'bg-[#171626] text-[#F5F3FF] border-[#6D28D9]/40';
          const Icon =
            t.kind === 'success'
              ? CheckCircle2
              : t.kind === 'error'
              ? AlertCircle
              : t.kind === 'xp'
              ? Sparkles
              : Info;
          return (
            <div
              key={t.id}
              className={`pointer-events-auto max-w-md w-full sm:w-auto px-4 py-3 rounded-2xl border shadow-xl flex items-center justify-between gap-3 text-xs font-bold backdrop-blur-md transition-all ${palette}`}
            >
              <div className="flex items-center gap-2">
                <Icon className={`w-4 h-4 shrink-0 ${t.kind === 'xp' ? 'text-[#A3E635]' : ''}`} />
                <span>{t.message}</span>
                {t.xpAmount ? (
                  <span className="px-2 py-0.5 rounded-lg bg-[#A3E635] text-[#1A1625] text-[11px] font-extrabold">
                    +{t.xpAmount} XP
                  </span>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => removeToast(t.id)}
                className="btn-icon-sm opacity-80 hover:opacity-100 cursor-pointer"
                aria-label="إغلاق الإشعار"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Floating +XP Popups */}
      {xpPopups.length > 0 && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[95] pointer-events-none flex flex-col items-center gap-1">
          {xpPopups.map((p) => (
            <div
              key={p.id}
              className="animate-float-xp px-4 py-1.5 rounded-full bg-[#6D28D9] text-[#A3E635] border border-[#A3E635]/50 shadow-lg text-sm font-extrabold"
            >
              +{p.amount} XP ⚡
            </div>
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
};

export const EmptyState: React.FC<{
  title: string;
  subtitle: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}> = ({ title, subtitle, actionLabel, onAction, icon }) => (
  <div className="sh-card p-8 text-center flex flex-col items-center justify-center gap-3" dir="rtl">
    <div className="w-20 h-20 rounded-2xl bg-[#6D28D9]/10 dark:bg-[#8B5CF6]/15 border border-[#6D28D9]/25 flex items-center justify-center text-[#6D28D9] dark:text-[#A3E635]">
      {icon || (
        <svg viewBox="0 0 64 64" className="w-11 h-11" fill="none" aria-hidden="true">
          <rect x="10" y="14" width="44" height="36" rx="8" stroke="currentColor" strokeWidth="2.5" />
          <path d="M20 26h24M20 34h16" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="48" cy="46" r="9" fill="#A3E635" stroke="#1A1625" strokeWidth="2" />
          <path d="M44.5 46h7M48 42.5v7" stroke="#1A1625" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}
    </div>
    <h3 className="text-base font-extrabold">{title}</h3>
    <p className="text-xs text-[var(--sh-muted)] max-w-md leading-relaxed">{subtitle}</p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="btn-3d btn-3d-primary px-5 py-2.5 text-xs font-extrabold mt-1"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const SkeletonGrid: React.FC<{ count?: number; columns?: 1 | 2 | 3 }> = ({
  count = 6,
  columns = 3,
}) => {
  const gridCls =
    columns === 1
      ? 'grid-cols-1'
      : columns === 2
      ? 'grid-cols-1 md:grid-cols-2'
      : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';
  return (
    <div className={`grid ${gridCls} gap-4`} aria-label="جاري التحميل">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="sh-card p-5 space-y-3">
          <div className="h-4 w-24 rounded-lg skeleton-shimmer" />
          <div className="h-5 w-4/5 rounded-lg skeleton-shimmer" />
          <div className="h-3 w-full rounded-lg skeleton-shimmer" />
          <div className="h-3 w-2/3 rounded-lg skeleton-shimmer" />
          <div className="h-10 w-full rounded-xl skeleton-shimmer mt-2" />
        </div>
      ))}
    </div>
  );
};
