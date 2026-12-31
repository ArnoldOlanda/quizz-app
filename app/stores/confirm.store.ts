import { create } from 'zustand';

/**
 * A blocking yes/no question shown in a modal (see `ConfirmDialog`).
 *
 * `confirm()` returns a promise, so a caller reads like the native alert it
 * replaces but without nesting its work inside a button callback:
 *
 *   if (!(await confirm({ title, message, destructive: true }))) return;
 */

export interface ConfirmOptions {
  title: string;
  message: string;
  /** Defaults to "Aceptar". */
  confirmLabel?: string;
  /** Defaults to "Cancelar". */
  cancelLabel?: string;
  /** Styles the confirm action as a destructive one. */
  destructive?: boolean;
}

export interface ConfirmRequest {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive: boolean;
}

interface ConfirmState {
  request: ConfirmRequest | null;
  /** Answers the open request and closes it. No-op when nothing is open. */
  resolve: (accepted: boolean) => void;
}

/** The resolver of the open request, kept out of the (serializable) state. */
let pending: ((accepted: boolean) => void) | null = null;

export const useConfirmStore = create<ConfirmState>((set) => ({
  request: null,
  resolve: (accepted) => {
    const settle = pending;
    pending = null;
    set({ request: null });
    settle?.(accepted);
  },
}));

export function confirm(options: ConfirmOptions): Promise<boolean> {
  // Only one question at a time: a newer one cancels the one still open.
  useConfirmStore.getState().resolve(false);

  return new Promise<boolean>((resolve) => {
    pending = resolve;
    useConfirmStore.setState({
      request: {
        title: options.title,
        message: options.message,
        confirmLabel: options.confirmLabel ?? 'Aceptar',
        cancelLabel: options.cancelLabel ?? 'Cancelar',
        destructive: options.destructive ?? false,
      },
    });
  });
}
