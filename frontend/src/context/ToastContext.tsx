import React, { createContext, useContext, useState, useCallback, useId } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  duration?: number;
}

interface ToastContextType {
  toasts: ToastItem[];
  showToast: (type: ToastType, message: string, title?: string, duration?: number) => void;
  removeToast: (id: string) => void;
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  warning: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

// Standalone global trigger
let globalToastHandler: ((type: ToastType, message: string, title?: string) => void) | null = null;

export const toast = {
  success: (message: string, title?: string) => globalToastHandler?.('success', message, title),
  error: (message: string, title?: string) => globalToastHandler?.('error', message, title),
  warning: (message: string, title?: string) => globalToastHandler?.('warning', message, title),
  info: (message: string, title?: string) => globalToastHandler?.('info', message, title),
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (type: ToastType, message: string, title?: string, duration: number = 4000) => {
      const id = `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const newToast: ToastItem = { id, type, title, message, duration };

      setToasts((prev) => [newToast, ...prev.slice(0, 4)]); // max 5 visible

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
    },
    [removeToast]
  );

  const success = useCallback((msg: string, title?: string) => showToast('success', msg, title || 'Success'), [showToast]);
  const error = useCallback((msg: string, title?: string) => showToast('error', msg, title || 'Error'), [showToast]);
  const warning = useCallback((msg: string, title?: string) => showToast('warning', msg, title || 'Warning'), [showToast]);
  const info = useCallback((msg: string, title?: string) => showToast('info', msg, title || 'Notice'), [showToast]);

  // Connect global handler
  globalToastHandler = showToast;

  return (
    <ToastContext.Provider
      value={{
        toasts,
        showToast,
        removeToast,
        success,
        error,
        warning,
        info,
      }}
    >
      {children}

      {/* Floating Premium Toast Container */}
      <div
        className="fixed top-5 right-5 z-[9999] flex flex-col gap-3 pointer-events-none max-w-sm sm:max-w-md w-full px-4 sm:px-0"
        aria-live="polite"
      >
        {toasts.map((t) => {
          const config = {
            success: {
              icon: CheckCircle2,
              iconColor: 'text-emerald-500',
              badgeBg: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200/50',
              accentLine: 'bg-emerald-500',
              defaultTitle: 'Success',
            },
            error: {
              icon: AlertCircle,
              iconColor: 'text-rose-500',
              badgeBg: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200/50',
              accentLine: 'bg-rose-500',
              defaultTitle: 'Action Failed',
            },
            warning: {
              icon: AlertTriangle,
              iconColor: 'text-amber-500',
              badgeBg: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200/50',
              accentLine: 'bg-amber-500',
              defaultTitle: 'Attention',
            },
            info: {
              icon: Info,
              iconColor: 'text-[#4a37b3]',
              badgeBg: 'bg-purple-50 dark:bg-purple-950/40 text-[#4a37b3] dark:text-purple-300 border-purple-200/50',
              accentLine: 'bg-[#4a37b3]',
              defaultTitle: 'Information',
            },
          }[t.type];

          const IconComponent = config.icon;

          return (
            <div
              key={t.id}
              className="pointer-events-auto backdrop-blur-xl bg-white/95 dark:bg-[#151529]/95 border border-slate-200/80 dark:border-white/10 shadow-[0_12px_40px_rgba(0,0,0,0.18)] rounded-2xl p-4 flex items-start gap-3.5 transition-all duration-300 animate-in fade-in slide-in-from-top-3 relative overflow-hidden group"
            >
              {/* Left Accent Color Line */}
              <div className={`absolute left-0 top-0 bottom-0 w-1 ${config.accentLine}`} />

              {/* Glowing Icon Circle */}
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${config.badgeBg} shadow-xs`}
              >
                <IconComponent className={`w-5 h-5 ${config.iconColor}`} />
              </div>

              {/* Message Content */}
              <div className="flex-1 min-w-0 pr-2">
                <h4 className="text-xs font-bold text-gray-900 dark:text-white tracking-wide">
                  {t.title || config.defaultTitle}
                </h4>
                <p className="text-[12px] text-gray-600 dark:text-gray-300 leading-snug mt-0.5 break-words">
                  {t.message}
                </p>
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={() => removeToast(t.id)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 transition cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

