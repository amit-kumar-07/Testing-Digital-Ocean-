// ════════════════════════════════════════════════════════════
//  DialogContext — Imperative dialog system
//  Usage:
//    const dialog = useDialog();
//    const ok = await dialog.confirm({ title: '...', message: '...' });
//    dialog.alert({ title: 'Done', variant: 'success' });
//    dialog.actionSheet({ title: 'Choose', buttons: [...] });
// ════════════════════════════════════════════════════════════

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
} from 'react';
import ConfirmDialog, {
  ConfirmDialogProps,
  DialogVariant,
  DialogButton,
} from '../components/ConfirmDialog';

// ─── Public API types ──────────────────────────────────────

export interface ConfirmOptions {
  title: string;
  message?: string;
  variant?: DialogVariant;
  confirmText?: string;
  cancelText?: string;
  icon?: React.ReactNode | null;
  loading?: boolean;
}

export interface AlertOptions {
  title: string;
  message?: string;
  variant?: DialogVariant;
  confirmText?: string;
  icon?: React.ReactNode | null;
}

export interface ActionSheetOptions {
  title: string;
  message?: string;
  variant?: DialogVariant;
  buttons: DialogButton[];
  icon?: React.ReactNode | null;
}

export interface DialogAPI {
  /** Show a confirm dialog (2 buttons). Resolves true if confirmed, false if cancelled. */
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  /** Show a single-button alert dialog. Resolves when dismissed. */
  alert: (options: AlertOptions) => Promise<void>;
  /** Show an action-sheet style dialog with multiple buttons. */
  actionSheet: (options: ActionSheetOptions) => Promise<void>;
}

// ─── Context ───────────────────────────────────────────────
const DialogContext = createContext<DialogAPI | null>(null);

export function useDialog(): DialogAPI {
  const ctx = useContext(DialogContext);
  if (!ctx) {
    throw new Error('useDialog must be used within <DialogProvider>');
  }
  return ctx;
}

// ─── Provider ──────────────────────────────────────────────
type DialogState = Partial<ConfirmDialogProps> & { visible: boolean };

const INITIAL: DialogState = { visible: false, title: '' };

export function DialogProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DialogState>(INITIAL);
  const resolveRef = useRef<((value: boolean) => void) | null>(null);

  const dismiss = useCallback(() => {
    setState(INITIAL);
    resolveRef.current?.(false);
    resolveRef.current = null;
  }, []);

  // ── confirm ──────────────────────────────────────────────
  const confirm = useCallback(
    (options: ConfirmOptions): Promise<boolean> => {
      return new Promise<boolean>((resolve) => {
        resolveRef.current = resolve;
        setState({
          visible: true,
          variant: options.variant ?? 'destructive',
          title: options.title,
          message: options.message,
          confirmText: options.confirmText,
          cancelText: options.cancelText,
          icon: options.icon,
          singleButton: false,
          buttons: undefined,
          onConfirm: () => {
            setState(INITIAL);
            resolve(true);
            resolveRef.current = null;
          },
          onCancel: () => {
            setState(INITIAL);
            resolve(false);
            resolveRef.current = null;
          },
        });
      });
    },
    [],
  );

  // ── alert (single button) ───────────────────────────────
  const alert = useCallback(
    (options: AlertOptions): Promise<void> => {
      return new Promise<void>((resolve) => {
        resolveRef.current = () => resolve() as any;
        setState({
          visible: true,
          variant: options.variant ?? 'info',
          title: options.title,
          message: options.message,
          confirmText: options.confirmText ?? 'OK',
          icon: options.icon,
          singleButton: true,
          buttons: undefined,
          hideClose: true,
          onConfirm: () => {
            setState(INITIAL);
            resolve();
            resolveRef.current = null;
          },
          onCancel: () => {
            setState(INITIAL);
            resolve();
            resolveRef.current = null;
          },
        });
      });
    },
    [],
  );

  // ── actionSheet ──────────────────────────────────────────
  const actionSheet = useCallback(
    (options: ActionSheetOptions): Promise<void> => {
      return new Promise<void>((resolve) => {
        resolveRef.current = () => resolve() as any;
        setState({
          visible: true,
          variant: options.variant ?? 'info',
          title: options.title,
          message: options.message,
          icon: options.icon,
          singleButton: false,
          buttons: options.buttons,
          onCancel: () => {
            setState(INITIAL);
            resolve();
            resolveRef.current = null;
          },
        });
      });
    },
    [],
  );

  const api = useRef<DialogAPI>({ confirm, alert, actionSheet }).current;
  // Keep api methods stable but always use freshest callbacks
  api.confirm = confirm;
  api.alert = alert;
  api.actionSheet = actionSheet;

  return (
    <DialogContext.Provider value={api}>
      {children}
      <ConfirmDialog
        visible={state.visible}
        variant={state.variant}
        title={state.title ?? ''}
        message={state.message}
        confirmText={state.confirmText}
        cancelText={state.cancelText}
        onConfirm={state.onConfirm ?? dismiss}
        onCancel={state.onCancel ?? dismiss}
        loading={state.loading}
        icon={state.icon}
        buttons={state.buttons}
        hideClose={state.hideClose}
        singleButton={state.singleButton}
      />
    </DialogContext.Provider>
  );
}
