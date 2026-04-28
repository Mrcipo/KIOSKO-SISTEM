import { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';

/* ── Toast item config ─────────────────────────────────── */
const CONFIG = {
  success: { Icon: CheckCircle, cls: 'bg-emerald-50 border-emerald-200 text-emerald-800', icon: 'text-emerald-500' },
  error:   { Icon: XCircle,     cls: 'bg-red-50 border-red-200 text-red-800',             icon: 'text-red-500'     },
  warning: { Icon: AlertTriangle, cls: 'bg-amber-50 border-amber-200 text-amber-800',     icon: 'text-amber-500'   },
  info:    { Icon: Info,         cls: 'bg-blue-50 border-blue-200 text-blue-800',          icon: 'text-blue-500'    },
};

/* ── Toast item ────────────────────────────────────────── */
function ToastItem({ toast, onRemove }) {
  const { Icon, cls, icon } = CONFIG[toast.type] ?? CONFIG.info;
  return (
    <div className={`flex w-[calc(100vw-2rem)] max-w-sm items-start gap-3 rounded-xl border px-4 py-3 shadow-lg animate-toast-enter sm:w-80 ${cls}`}>
      <Icon size={16} className={`shrink-0 mt-0.5 ${icon}`} />
      <p className="flex-1 text-sm font-medium leading-snug">{toast.message}</p>
      <button
        type="button"
        onClick={() => onRemove(toast.id)}
        className="shrink-0 opacity-50 hover:opacity-100 transition-opacity"
        aria-label="Cerrar notificación"
      >
        <X size={14} />
      </button>
    </div>
  );
}

/* ── Toast container ───────────────────────────────────── */
function ToastContainer({ toasts, onRemove }) {
  if (!toasts.length) return null;
  return (
    <div className="fixed inset-x-4 bottom-4 z-[200] flex flex-col gap-2 pointer-events-none sm:inset-x-auto sm:right-5 sm:bottom-5">
      {toasts.map(t => (
        <div key={t.id} className="pointer-events-auto">
          <ToastItem toast={t} onRemove={onRemove} />
        </div>
      ))}
    </div>
  );
}

/* ── Context ───────────────────────────────────────────── */
const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const remove = useCallback((id) => {
    setToasts(t => t.filter(x => x.id !== id));
  }, []);

  const add = useCallback((message, type = 'info', duration = 4000) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts(t => [...t, { id, message, type }]);
    if (duration > 0) {
      setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), duration);
    }
  }, []);

  const toast = useMemo(() => ({
    success: (msg, dur)    => add(msg, 'success', dur ?? 4000),
    error:   (msg, dur)    => add(msg, 'error',   dur ?? 6000),
    warning: (msg, dur)    => add(msg, 'warning',  dur ?? 4000),
    info:    (msg, dur)    => add(msg, 'info',     dur ?? 4000),
    clear:   ()            => setToasts([]),
  }), [add]);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <ToastContainer toasts={toasts} onRemove={remove} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
