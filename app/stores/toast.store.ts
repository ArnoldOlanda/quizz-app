import { create } from 'zustand';

/**
 * Transient, non-blocking messages ("toasts").
 *
 * Anything that only informs (a failed copy, a closed room, a lost network)
 * goes here instead of a native alert, so it matches the app and never
 * interrupts what the person is doing. A decision that must stop the flow is
 * a confirmation instead (see `confirm.store.ts`).
 *
 * The store only holds the queue. `ToastHost` renders it and owns the timers.
 */

export type ToastTone = 'danger' | 'success' | 'info';

export interface Toast {
  id: string;
  /** Optional identity: showing a toast with the same key replaces it in place. */
  key?: string;
  tone: ToastTone;
  title?: string;
  message: string;
  /** Milliseconds on screen, or `null` to stay until dismissed. */
  duration: number | null;
}

export interface ToastInput {
  key?: string;
  tone: ToastTone;
  title?: string;
  message: string;
  /** Defaults to `DEFAULT_TOAST_DURATION`. `null` keeps the toast on screen. */
  duration?: number | null;
}

export const DEFAULT_TOAST_DURATION = 4000;
const MAX_VISIBLE_TOASTS = 3;

interface ToastState {
  toasts: Toast[];
  show: (input: ToastInput) => string;
  dismiss: (id: string) => void;
  dismissKey: (key: string) => void;
}

let nextId = 0;

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],

  show: (input) => {
    nextId += 1;
    const toast: Toast = {
      id: `toast-${nextId}`,
      key: input.key,
      tone: input.tone,
      title: input.title,
      message: input.message,
      duration: input.duration === undefined ? DEFAULT_TOAST_DURATION : input.duration,
    };

    set((state) => {
      const sameKey = toast.key
        ? state.toasts.findIndex((current) => current.key === toast.key)
        : -1;
      const next =
        sameKey >= 0
          ? state.toasts.map((current, index) => (index === sameKey ? toast : current))
          : [...state.toasts, toast];
      return { toasts: next.slice(-MAX_VISIBLE_TOASTS) };
    });

    return toast.id;
  },

  dismiss: (id) =>
    set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) })),

  dismissKey: (key) =>
    set((state) => ({ toasts: state.toasts.filter((toast) => toast.key !== key) })),
}));

/**
 * Imperative API, usable from hooks, callbacks and socket handlers without
 * subscribing a component to the store.
 */
export const toast = {
  show: (input: ToastInput) => useToastStore.getState().show(input),
  error: (title: string, message?: string) =>
    useToastStore.getState().show(withTitle('danger', title, message)),
  success: (title: string, message?: string) =>
    useToastStore.getState().show(withTitle('success', title, message)),
  info: (title: string, message?: string) =>
    useToastStore.getState().show(withTitle('info', title, message)),
};

/** One argument is the message itself; two are a title and its message. */
function withTitle(tone: ToastTone, first: string, second?: string): ToastInput {
  return second === undefined
    ? { tone, message: first }
    : { tone, title: first, message: second };
}
