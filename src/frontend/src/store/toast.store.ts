// src/store/toast.store.ts
import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
}

interface ToastStore {
  toasts: Toast[];
  addToast: (message: string, type: ToastType, duration?: number) => void;
  removeToast: (id: string) => void;
}

const recentToastsCache = new Map<string, number>();

export const useToastStore = create<ToastStore>((set, get) => ({
  toasts: [],

  addToast: (message, type, duration = 5000) => {
    const key = `${type}:${message.trim()}`;
    const now = Date.now();
    const lastDispatched = recentToastsCache.get(key) || 0;

    // Suppress duplicate toasts with the same message and type within a 2-second window
    if (now - lastDispatched < 2000) {
      return;
    }
    recentToastsCache.set(key, now);

    // Clean up cache entries older than 10 seconds
    if (recentToastsCache.size > 20) {
      for (const [k, timestamp] of recentToastsCache.entries()) {
        if (now - timestamp > 10000) {
          recentToastsCache.delete(k);
        }
      }
    }

    const id = Math.random().toString(36).substring(2, 9);
    const newToast: Toast = { id, message, type, duration };

    set((state) => {
      // Don't add if identical toast is already visible
      if (state.toasts.some((t) => t.message === message && t.type === type)) {
        return state;
      }

      // Keep a max limit of 3 active toasts on screen to prevent visual clutter
      const currentToasts = state.toasts.length >= 3
        ? state.toasts.slice(1)
        : state.toasts;
      return {
        toasts: [...currentToasts, newToast],
      };
    });

    if (duration > 0) {
      setTimeout(() => {
        get().removeToast(id);
      }, duration);
    }
  },

  removeToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },
}));