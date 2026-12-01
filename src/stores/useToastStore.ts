import { create } from 'zustand';
import { ToastItem } from '@/types';
import { useStorefrontStore } from './useStorefrontStore';

const TOAST_EXIT_MS = 230;
const autoDismissTimers = new Map<string, number>();
const removeTimers = new Map<string, number>();

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const clearToastTimers = (id: string) => {
  const autoTimer = autoDismissTimers.get(id);
  if (autoTimer !== undefined) {
    window.clearTimeout(autoTimer);
    autoDismissTimers.delete(id);
  }
  const removeTimer = removeTimers.get(id);
  if (removeTimer !== undefined) {
    window.clearTimeout(removeTimer);
    removeTimers.delete(id);
  }
};

interface ToastState {
  toasts: ToastItem[];
  showToast: (
    message: string,
    type?: ToastItem['type'],
    duration?: number,
    subtitle?: string,
    presentation?: ToastItem['presentation']
  ) => void;
  dismissToast: (id: string) => void;
}

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  showToast: (message, type = 'success', duration, subtitle, presentation) => {
    const id = Math.random().toString(36).substring(2, 9);
    const configuredDuration =
      duration ?? useStorefrontStore.getState().cms.rules.toastDurationMs ?? 4000;
    const newToast: ToastItem = {
      id,
      message,
      subtitle,
      presentation,
      type,
      duration: configuredDuration,
      isExiting: false,
    };

    set((state) => {
      const kept = state.toasts.slice(-2);
      const keptIds = new Set(kept.map((t) => t.id));
      state.toasts.forEach((t) => {
        if (!keptIds.has(t.id)) clearToastTimers(t.id);
      });
      return { toasts: [...kept, newToast] };
    });

    if (configuredDuration > 0 && typeof window !== 'undefined') {
      const timer = window.setTimeout(() => {
        autoDismissTimers.delete(id);
        get().dismissToast(id);
      }, configuredDuration);
      autoDismissTimers.set(id, timer);
    }
  },
  dismissToast: (id) => {
    const target = get().toasts.find((t) => t.id === id);
    if (!target || target.isExiting) return;

    const autoTimer = autoDismissTimers.get(id);
    if (autoTimer !== undefined) {
      window.clearTimeout(autoTimer);
      autoDismissTimers.delete(id);
    }

    if (typeof window === 'undefined' || prefersReducedMotion()) {
      clearToastTimers(id);
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
      return;
    }

    set((state) => ({
      toasts: state.toasts.map((t) =>
        t.id === id ? { ...t, isExiting: true } : t
      ),
    }));

    const removeTimer = window.setTimeout(() => {
      removeTimers.delete(id);
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    }, TOAST_EXIT_MS);
    removeTimers.set(id, removeTimer);
  },
}));
