import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import {
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Info,
  Trash2,
  XCircle,
  HelpCircle,
  X,
  Loader2,
  type LucideIcon
} from 'lucide-react';

export type ConfirmType = 'danger' | 'warning' | 'success' | 'info' | 'neutral';

export interface ConfirmOptions {
  title?: string;
  message: string | React.ReactNode;
  recordName?: string;
  recordId?: string | number;
  identifier?: string | number;
  type?: ConfirmType;
  icon?: LucideIcon;
  confirmText?: string;
  cancelText?: string;
  confirmButtonColor?: string;
  /** Whether to prompt for reason/text input (e.g. for rejection, cancellation note) */
  inputPrompt?: string;
  inputPlaceholder?: string;
  inputRequired?: boolean;
  initialInputValue?: string;
  inputValidation?: (val: string) => string | null | undefined;
  /** Optional async action. If provided, dialog shows loading state and only closes on success */
  onConfirm?: (inputValue?: string) => Promise<any> | any;
  /** Optional cancel action */
  onCancel?: () => Promise<any> | any;
}

export interface PromptOptions extends Omit<ConfirmOptions, 'inputRequired'> {
  inputRequired?: boolean;
}

export interface AlertOptions {
  title?: string;
  message: string | React.ReactNode;
  type?: 'info' | 'success' | 'warning' | 'error';
  buttonText?: string;
  icon?: LucideIcon;
  onClose?: () => void;
}

interface DialogState {
  isOpen: boolean;
  mode: 'confirm' | 'prompt' | 'alert';
  options: ConfirmOptions;
  inputValue: string;
  inputError: string | null;
  isLoading: boolean;
  resolve?: (value?: any) => void;
}

interface ConfirmContextType {
  confirm: (options: ConfirmOptions | string) => Promise<boolean>;
  prompt: (options: PromptOptions | string) => Promise<string | null>;
  alert: (options: AlertOptions | string) => Promise<void>;
  confirmAction: (options: ConfirmOptions) => Promise<{ confirmed: boolean; reason?: string }>;
}

const ConfirmContext = createContext<ConfirmContextType | undefined>(undefined);

// Standalone global triggers (for non-hook or utility invocation)
let globalConfirmHandler: ((options: ConfirmOptions | string) => Promise<boolean>) | null = null;
let globalPromptHandler: ((options: PromptOptions | string) => Promise<string | null>) | null = null;
let globalAlertHandler: ((options: AlertOptions | string) => Promise<void>) | null = null;

export const globalConfirm = (options: ConfirmOptions | string) => {
  if (!globalConfirmHandler) {
    console.warn('GlobalConfirmProvider is not mounted yet');
    return Promise.resolve(false);
  }
  return globalConfirmHandler(options);
};

export const globalPrompt = (options: PromptOptions | string) => {
  if (!globalPromptHandler) {
    console.warn('GlobalConfirmProvider is not mounted yet');
    return Promise.resolve(null);
  }
  return globalPromptHandler(options);
};

export const globalAlert = (options: AlertOptions | string) => {
  if (!globalAlertHandler) {
    console.warn('GlobalConfirmProvider is not mounted yet');
    return Promise.resolve();
  }
  return globalAlertHandler(options);
};

export const GlobalConfirmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dialog, setDialog] = useState<DialogState>({
    isOpen: false,
    mode: 'confirm',
    options: { message: '' },
    inputValue: '',
    inputError: null,
    isLoading: false,
  });

  const inputRef = useRef<HTMLTextAreaElement | HTMLInputElement | null>(null);
  const confirmButtonRef = useRef<HTMLButtonElement | null>(null);

  // Focus management
  useEffect(() => {
    if (dialog.isOpen) {
      const timer = setTimeout(() => {
        if (dialog.mode === 'prompt' || dialog.options.inputPrompt) {
          inputRef.current?.focus();
        } else {
          confirmButtonRef.current?.focus();
        }
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [dialog.isOpen, dialog.mode, dialog.options.inputPrompt]);

  // Keyboard accessibility
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!dialog.isOpen || dialog.isLoading) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        handleCancel();
      } else if (e.key === 'Enter' && !e.shiftKey) {
        // If textarea with shift, allow multiline; otherwise confirm on Ctrl/Cmd+Enter or single input
        const isTextarea = document.activeElement?.tagName === 'TEXTAREA';
        if (!isTextarea || e.ctrlKey || e.metaKey) {
          e.preventDefault();
          handleConfirm();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dialog]);

  const confirm = useCallback((opts: ConfirmOptions | string): Promise<boolean> => {
    const options: ConfirmOptions = typeof opts === 'string' ? { message: opts } : opts;

    return new Promise<boolean>((resolve) => {
      setDialog({
        isOpen: true,
        mode: 'confirm',
        options: {
          type: 'danger',
          confirmText: 'Yes, Proceed',
          cancelText: 'Cancel',
          ...options,
        },
        inputValue: options.initialInputValue || '',
        inputError: null,
        isLoading: false,
        resolve,
      });
    });
  }, []);

  const prompt = useCallback((opts: PromptOptions | string): Promise<string | null> => {
    const options: PromptOptions = typeof opts === 'string' ? { message: opts } : opts;

    return new Promise<string | null>((resolve) => {
      setDialog({
        isOpen: true,
        mode: 'prompt',
        options: {
          type: 'warning',
          confirmText: 'Submit',
          cancelText: 'Cancel',
          inputPrompt: options.inputPrompt || 'Please enter details:',
          inputPlaceholder: options.inputPlaceholder || 'Type here...',
          inputRequired: options.inputRequired ?? true,
          ...options,
        },
        inputValue: options.initialInputValue || '',
        inputError: null,
        isLoading: false,
        resolve,
      });
    });
  }, []);

  const alert = useCallback((opts: AlertOptions | string): Promise<void> => {
    const options: AlertOptions = typeof opts === 'string' ? { message: opts } : opts;

    return new Promise<void>((resolve) => {
      const typeMapping: Record<string, ConfirmType> = {
        info: 'info',
        success: 'success',
        warning: 'warning',
        error: 'danger',
      };

      setDialog({
        isOpen: true,
        mode: 'alert',
        options: {
          title: options.title || (options.type === 'error' ? 'Notice' : options.type === 'warning' ? 'Warning' : options.type === 'success' ? 'Success' : 'Information'),
          message: options.message,
          type: typeMapping[options.type || 'info'] || 'info',
          confirmText: options.buttonText || 'OK',
          icon: options.icon,
        },
        inputValue: '',
        inputError: null,
        isLoading: false,
        resolve,
      });
    });
  }, []);

  const confirmAction = useCallback(async (options: ConfirmOptions): Promise<{ confirmed: boolean; reason?: string }> => {
    return new Promise((resolve) => {
      setDialog({
        isOpen: true,
        mode: options.inputPrompt ? 'prompt' : 'confirm',
        options: {
          type: 'danger',
          confirmText: 'Confirm',
          cancelText: 'Cancel',
          ...options,
        },
        inputValue: options.initialInputValue || '',
        inputError: null,
        isLoading: false,
        resolve: (val: any) => {
          if (options.inputPrompt) {
            resolve({ confirmed: val !== null, reason: val || undefined });
          } else {
            resolve({ confirmed: Boolean(val) });
          }
        },
      });
    });
  }, []);

  // Connect global static handlers
  globalConfirmHandler = confirm;
  globalPromptHandler = prompt;
  globalAlertHandler = alert;

  const handleCancel = async () => {
    if (dialog.isLoading) return;

    if (dialog.options.onCancel) {
      try {
        await dialog.options.onCancel();
      } catch (err) {
        console.error('Error during onCancel:', err);
      }
    }

    if (dialog.resolve) {
      if (dialog.mode === 'prompt') {
        dialog.resolve(null);
      } else if (dialog.mode === 'alert') {
        (dialog.resolve as any)();
      } else {
        dialog.resolve(false);
      }
    }

    setDialog((prev) => ({ ...prev, isOpen: false, isLoading: false }));
  };

  const handleConfirm = async () => {
    const { options, mode, inputValue } = dialog;

    // Validate input if prompt or inputPrompt is active
    if (mode === 'prompt' || options.inputPrompt) {
      if (options.inputRequired && !inputValue.trim()) {
        setDialog((prev) => ({ ...prev, inputError: 'This field is required to proceed.' }));
        return;
      }
      if (options.inputValidation) {
        const customErr = options.inputValidation(inputValue);
        if (customErr) {
          setDialog((prev) => ({ ...prev, inputError: customErr }));
          return;
        }
      }
    }

    if (options.onConfirm) {
      setDialog((prev) => ({ ...prev, isLoading: true, inputError: null }));
      try {
        await options.onConfirm(inputValue);
      } catch (err: any) {
        setDialog((prev) => ({
          ...prev,
          isLoading: false,
          inputError: err?.message || err?.data?.message || 'Operation failed. Please try again.',
        }));
        return; // Keep modal open so user sees error and can retry
      }
    }

    if (dialog.resolve) {
      if (mode === 'prompt') {
        dialog.resolve(inputValue.trim());
      } else if (mode === 'alert') {
        (dialog.resolve as any)();
      } else {
        dialog.resolve(true);
      }
    }

    setDialog((prev) => ({ ...prev, isOpen: false, isLoading: false }));
  };

  // Visual Theme Configuration
  const typeConfig: Record<
    ConfirmType,
    {
      icon: LucideIcon;
      badgeBg: string;
      badgeBorder: string;
      iconColor: string;
      buttonBg: string;
      defaultTitle: string;
    }
  > = {
    danger: {
      icon: Trash2,
      badgeBg: 'bg-rose-50 dark:bg-rose-950/40',
      badgeBorder: 'border-rose-200 dark:border-rose-900/50',
      iconColor: 'text-rose-600 dark:text-rose-400',
      buttonBg: 'bg-rose-600 hover:bg-rose-700 text-white shadow-xs focus:ring-rose-500',
      defaultTitle: 'Delete Record?',
    },
    warning: {
      icon: AlertTriangle,
      badgeBg: 'bg-amber-50 dark:bg-amber-950/40',
      badgeBorder: 'border-amber-200 dark:border-amber-900/50',
      iconColor: 'text-amber-600 dark:text-amber-400',
      buttonBg: 'bg-amber-600 hover:bg-amber-700 text-white shadow-xs focus:ring-amber-500',
      defaultTitle: 'Confirm Action',
    },
    success: {
      icon: CheckCircle2,
      badgeBg: 'bg-emerald-50 dark:bg-emerald-950/40',
      badgeBorder: 'border-emerald-200 dark:border-emerald-900/50',
      iconColor: 'text-emerald-600 dark:text-emerald-400',
      buttonBg: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs focus:ring-emerald-500',
      defaultTitle: 'Approve Request?',
    },
    info: {
      icon: Info,
      badgeBg: 'bg-blue-50 dark:bg-blue-950/40',
      badgeBorder: 'border-blue-200 dark:border-blue-900/50',
      iconColor: 'text-blue-600 dark:text-blue-400',
      buttonBg: 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs focus:ring-blue-500',
      defaultTitle: 'Notice',
    },
    neutral: {
      icon: HelpCircle,
      badgeBg: 'bg-slate-100 dark:bg-slate-800',
      badgeBorder: 'border-slate-200 dark:border-slate-700',
      iconColor: 'text-slate-600 dark:text-slate-300',
      buttonBg: 'bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700 text-white shadow-xs focus:ring-slate-500',
      defaultTitle: 'Are you sure?',
    },
  };

  const currentType = dialog.options.type || 'neutral';
  const cfg = typeConfig[currentType];
  const IconComponent = dialog.options.icon || cfg.icon;

  return (
    <ConfirmContext.Provider value={{ confirm, prompt, alert, confirmAction }}>
      {children}

      {/* Global Modal Overlay */}
      {dialog.isOpen && (
        <div
          className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            // Dismiss if clicking backdrop outside card and not loading
            if (e.target === e.currentTarget && !dialog.isLoading) {
              handleCancel();
            }
          }}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-[#151529] rounded-2xl border border-slate-200 dark:border-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.25)] overflow-hidden animate-in zoom-in-95 duration-200 text-slate-800 dark:text-slate-100 flex flex-col"
          >
            {/* Header Bar */}
            <div className="p-6 pb-4 flex items-start gap-4">
              <div
                className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 ${cfg.badgeBg} ${cfg.badgeBorder}`}
              >
                <IconComponent className={`w-6 h-6 ${cfg.iconColor}`} />
              </div>

              <div className="flex-1 min-w-0 pr-6">
                <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                  {dialog.options.title || cfg.defaultTitle}
                </h3>
                <div className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {dialog.options.message}
                </div>

                {/* Optional Record / Target Identifier Badge */}
                {(dialog.options.recordName || dialog.options.recordId || dialog.options.identifier) && (
                  <div className="mt-2.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs font-mono font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5 truncate">
                    <span className="text-slate-400 dark:text-slate-500 font-sans text-[11px] uppercase tracking-wider">Target:</span>
                    <span className="font-bold truncate">
                      {dialog.options.recordName || dialog.options.recordId || dialog.options.identifier}
                    </span>
                  </div>
                )}
              </div>

              {/* Close (X) button */}
              {!dialog.isLoading && (
                <button
                  type="button"
                  onClick={handleCancel}
                  className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 transition cursor-pointer"
                  aria-label="Close dialog"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Prompt Input / Rejection Reason Input Section */}
            {(dialog.mode === 'prompt' || dialog.options.inputPrompt) && (
              <div className="px-6 py-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {dialog.options.inputPrompt || 'Reason / Details'}
                  {dialog.options.inputRequired && <span className="text-rose-500 ml-1">*</span>}
                </label>
                <textarea
                  ref={inputRef as any}
                  rows={3}
                  value={dialog.inputValue}
                  disabled={dialog.isLoading}
                  placeholder={dialog.options.inputPlaceholder || 'Provide details or justification...'}
                  onChange={(e) =>
                    setDialog((prev) => ({
                      ...prev,
                      inputValue: e.target.value,
                      inputError: null,
                    }))
                  }
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-white/5 border border-slate-300 dark:border-white/15 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 text-slate-900 dark:text-white placeholder:text-slate-400 transition"
                />
                {dialog.inputError && (
                  <p className="mt-1 text-[11px] font-medium text-rose-500 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>{dialog.inputError}</span>
                  </p>
                )}
              </div>
            )}

            {/* Error Message if onConfirm throws */}
            {dialog.inputError && dialog.mode !== 'prompt' && !dialog.options.inputPrompt && (
              <div className="px-6 py-2">
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span className="leading-snug">{dialog.inputError}</span>
                </div>
              </div>
            )}

            {/* Action Buttons Footer */}
            <div className="px-6 py-4 mt-2 bg-slate-50/80 dark:bg-white/[0.02] border-t border-slate-200 dark:border-white/10 flex items-center justify-end gap-2.5">
              {dialog.mode !== 'alert' && (
                <button
                  type="button"
                  disabled={dialog.isLoading}
                  onClick={handleCancel}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer disabled:opacity-50"
                >
                  {dialog.options.cancelText || 'Cancel'}
                </button>
              )}

              <button
                ref={confirmButtonRef}
                type="button"
                disabled={dialog.isLoading}
                onClick={handleConfirm}
                className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl transition cursor-pointer disabled:opacity-50 ${
                  dialog.options.confirmButtonColor || cfg.buttonBg
                }`}
              >
                {dialog.isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {dialog.isLoading
                    ? 'Processing...'
                    : dialog.options.confirmText || (dialog.mode === 'alert' ? 'OK' : 'Confirm')}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
};

export const useConfirm = () => {
  const context = useContext(ConfirmContext);
  if (!context) {
    throw new Error('useConfirm must be used within a GlobalConfirmProvider');
  }
  return context;
};

export const useAlert = () => {
  const context = useContext(ConfirmContext);
  if (!context) {
    throw new Error('useAlert must be used within a GlobalConfirmProvider');
  }
  return { alert: context.alert };
};

export const usePrompt = () => {
  const context = useContext(ConfirmContext);
  if (!context) {
    throw new Error('usePrompt must be used within a GlobalConfirmProvider');
  }
  return { prompt: context.prompt };
};
