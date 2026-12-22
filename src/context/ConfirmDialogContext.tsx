import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, HelpCircle, X } from 'lucide-react';

export interface ConfirmOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warning' | 'default';
}

interface PendingConfirm extends ConfirmOptions {
  resolve: (confirmed: boolean) => void;
}

interface ConfirmDialogContextValue {
  confirm: (options: ConfirmOptions | string) => Promise<boolean>;
}

const ConfirmDialogContext = createContext<ConfirmDialogContextValue | undefined>(undefined);

export const ConfirmDialogProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [pending, setPending] = useState<PendingConfirm | null>(null);

  const settle = useCallback((confirmed: boolean) => {
    setPending((current) => {
      if (current) {
        current.resolve(confirmed);
      }
      return null;
    });
  }, []);

  const confirm = useCallback((options: ConfirmOptions | string): Promise<boolean> => {
    const normalized: ConfirmOptions = typeof options === 'string' ? { message: options } : options;
    return new Promise<boolean>((resolve) => {
      setPending((prev) => {
        if (prev) {
          prev.resolve(false);
        }
        return { ...normalized, resolve };
      });
    });
  }, []);

  useEffect(() => {
    if (!pending) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        settle(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pending, settle]);

  const tone = pending?.tone ?? 'warning';
  const isDanger = tone === 'danger';

  return (
    <ConfirmDialogContext.Provider value={{ confirm }}>
      {children}

      <AnimatePresence>
        {pending && (
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="app-confirm-dialog-title"
            aria-describedby="app-confirm-dialog-message"
            className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-warm-950/60 backdrop-blur-sm"
            onClick={() => settle(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-parchment border border-gold/50 shadow-2xl overflow-hidden"
            >
              <div className="p-5 sm:p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                        isDanger
                          ? 'bg-crimson/10 border-crimson/30 text-crimson'
                          : 'bg-saffron/15 border-gold/50 text-saffron-dark'
                      }`}
                    >
                      {isDanger ? (
                        <AlertTriangle className="w-5 h-5" />
                      ) : (
                        <HelpCircle className="w-5 h-5" />
                      )}
                    </div>
                    <div className="space-y-1">
                      <h3
                        id="app-confirm-dialog-title"
                        className="font-serif text-lg font-bold text-warm-900 leading-snug"
                      >
                        {pending.title || (isDanger ? 'Confirm Removal' : 'Please Confirm')}
                      </h3>
                      <p
                        id="app-confirm-dialog-message"
                        className="text-sm text-warm-700 leading-relaxed"
                      >
                        {pending.message}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => settle(false)}
                    aria-label="Close confirmation dialog"
                    className="p-1.5 rounded-lg text-warm-500 hover:text-warm-900 hover:bg-gold/15 transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-gold/25">
                  <button
                    type="button"
                    onClick={() => settle(false)}
                    className="px-4 py-2 rounded-xl border border-gold/40 bg-white text-warm-800 hover:bg-warm-100 text-xs font-bold transition-colors cursor-pointer"
                  >
                    {pending.cancelLabel || 'Cancel'}
                  </button>
                  <button
                    type="button"
                    autoFocus
                    onClick={() => settle(true)}
                    className={`px-4 py-2 rounded-xl text-white text-xs font-bold shadow-sm transition-colors cursor-pointer ${
                      isDanger
                        ? 'bg-crimson hover:bg-crimson-dark'
                        : 'bg-saffron hover:bg-saffron-dark'
                    }`}
                  >
                    {pending.confirmLabel || (isDanger ? 'Confirm Delete' : 'Confirm')}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </ConfirmDialogContext.Provider>
  );
};

export const useConfirmDialog = (): ConfirmDialogContextValue => {
  const ctx = useContext(ConfirmDialogContext);
  if (!ctx) {
    return {
      confirm: async () => false,
    };
  }
  return ctx;
};
