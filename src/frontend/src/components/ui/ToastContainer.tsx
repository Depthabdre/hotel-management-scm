// frontend/src/components/ui/ToastContainer.tsx
'use client';

import React from 'react';
import { useToastStore, Toast } from '@/store/toast.store';
import { X, CheckCircle, AlertTriangle, Info, WifiOff } from 'lucide-react';

const isNetworkError = (msg: string) =>
  msg.toLowerCase().includes('connection') || msg.toLowerCase().includes('offline');

export function ToastContainer() {
  const { toasts, removeToast } = useToastStore();

  if (toasts.length === 0) return null;

  const networkErrors = toasts.filter((t) => isNetworkError(t.message));
  const normalToasts = toasts.filter((t) => !isNetworkError(t.message));

  return (
    <>
      {/* Normal toasts — bottom-right */}
      {normalToasts.length > 0 && (
        <div
          style={{
            position: 'fixed',
            bottom: '32px',
            right: '32px',
            zIndex: 9999,
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            width: 'calc(100vw - 64px)',
            maxWidth: '384px',
            pointerEvents: 'none',
            boxSizing: 'border-box',
          }}
        >
          {normalToasts.map((toast) => (
            <ToastItem key={toast.id} toast={toast} onDismiss={removeToast} />
          ))}
        </div>
      )}

      {/* Network errors — top center */}
      {networkErrors.length > 0 && (
        <div
          style={{
            position: 'fixed',
            top: '32px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 10000,
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            width: 'calc(100vw - 64px)',
            maxWidth: '384px',
            pointerEvents: 'none',
            boxSizing: 'border-box',
          }}
        >
          {networkErrors.map((toast) => (
            <ToastItem key={toast.id} toast={toast} onDismiss={removeToast} />
          ))}
        </div>
      )}
    </>
  );
}

interface ToastItemProps {
  toast: Toast;
  onDismiss: (id: string) => void;
}

function ToastItem({ toast, onDismiss }: ToastItemProps) {
  const isNetwork = isNetworkError(toast.message);

  const getStyle = () => {
    switch (toast.type) {
      case 'success':
        return {
          container: 'bg-emerald-50 dark:bg-[#1a2e26] border-emerald-300 dark:border-emerald-700/80 text-emerald-950 dark:text-emerald-50',
          icon: <CheckCircle className="w-5 h-5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />,
        };
      case 'error':
        return {
          container: 'bg-rose-50 dark:bg-[#341a1e] border-rose-300 dark:border-rose-700/80 text-rose-950 dark:text-rose-50',
          icon: isNetwork
            ? <WifiOff className="w-5 h-5 flex-shrink-0 text-rose-600 dark:text-rose-400" />
            : <AlertTriangle className="w-5 h-5 flex-shrink-0 text-rose-600 dark:text-rose-400" />,
        };
      case 'warning':
        return {
          container: 'bg-amber-50 dark:bg-[#332b1a] border-amber-300 dark:border-amber-700/80 text-amber-950 dark:text-amber-50',
          icon: <AlertTriangle className="w-5 h-5 flex-shrink-0 text-amber-600 dark:text-amber-400" />,
        };
      case 'info':
      default:
        return {
          container: 'bg-sky-50 dark:bg-[#1a2836] border-sky-300 dark:border-sky-700/80 text-sky-950 dark:text-sky-50',
          icon: <Info className="w-5 h-5 flex-shrink-0 text-sky-600 dark:text-sky-400" />,
        };
    }
  };

  const { container, icon } = getStyle();

  return (
    <div
      className={`pointer-events-auto flex items-start justify-between gap-3 p-4 rounded-2xl border shadow-2xl transition-all duration-200 animate-in fade-in slide-in-from-bottom-3 font-poppins ${container}`}
      role="alert"
    >
      <div className="flex items-start gap-3 flex-1 min-w-0">
        <div className="flex-shrink-0 mt-0.5">{icon}</div>
        <div className="flex-1 text-sm font-medium leading-snug font-poppins break-words min-w-0 pr-1">
          {toast.message}
        </div>
      </div>
      <button
        onClick={() => onDismiss(toast.id)}
        className="flex-shrink-0 text-muted-foreground hover:text-foreground p-1 -mr-1 -mt-0.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
        aria-label="Dismiss notification"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}