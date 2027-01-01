import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export type ToastTone = 'success' | 'error' | 'info';

interface Toast {
  id: number;
  title: string;
  message: string;
  tone: ToastTone;
}

interface ToastValue {
  push: (message: string, tone?: ToastTone, title?: string) => void;
}

const ToastContext = createContext<ToastValue>({ push: () => {} });

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const push = useCallback((message: string, tone: ToastTone = 'info', title?: string) => {
    const id = Date.now() + Math.random();
    const fallback = tone === 'success' ? 'Success' : tone === 'error' ? 'Something went wrong' : 'Notice';
    setToasts((prev) => [...prev, { id, title: title || fallback, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5200);
  }, []);

  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-4 bottom-4 z-[80] flex flex-col gap-2.5 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-full sm:max-w-sm">
        <AnimatePresence initial={false}>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ duration: 0.2 }}
              className="pointer-events-auto flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-lg shadow-slate-900/10 dark:border-slate-700/80 dark:bg-slate-900"
            >
              <span
                className={`mt-0.5 shrink-0 ${
                  toast.tone === 'success'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : toast.tone === 'error'
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-brand-600 dark:text-brand-300'
                }`}
              >
                {toast.tone === 'success' ? (
                  <CheckCircle2 className="h-5 w-5" />
                ) : toast.tone === 'error' ? (
                  <AlertTriangle className="h-5 w-5" />
                ) : (
                  <Info className="h-5 w-5" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{toast.title}</p>
                <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">{toast.message}</p>
              </div>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
