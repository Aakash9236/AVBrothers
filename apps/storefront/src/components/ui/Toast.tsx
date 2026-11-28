'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useToastStore } from '@/store/toast';

export function ToastContainer() {
  const { toasts, dismiss } = useToastStore();

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-[60] flex max-w-sm flex-col gap-2"
    >
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className={`flex items-center gap-3 rounded-[2px] border px-4 py-3 text-xs font-medium shadow-lg ${
              t.type === 'success'
                ? 'border-emerald-700 bg-brand-900 text-white'
                : t.type === 'error'
                  ? 'border-red-700 bg-red-900 text-white'
                  : 'border-line-default bg-white text-ink-primary'
            }`}
          >
            {t.type === 'success' && <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-emerald-400" />}
            {t.type === 'error' && <AlertCircle className="h-4 w-4 flex-shrink-0 text-red-300" />}
            {t.type === 'info' && <Info className="h-4 w-4 flex-shrink-0 text-brand-500" />}
            <span className="flex-1">{t.message}</span>
            <button onClick={() => dismiss(t.id)} aria-label="Dismiss notification" className="opacity-70 hover:opacity-100">
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
