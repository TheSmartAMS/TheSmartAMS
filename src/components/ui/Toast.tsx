import { type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, AlertCircle, Info, XCircle, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: string;
  type: ToastType;
  message: string;
}

interface ToastContainerProps {
  toasts: Toast[];
  onDismiss: (id: string) => void;
}

const icons = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
  warning: AlertCircle,
};

const colors = {
  success: 'bg-success-500',
  error: 'bg-error-500',
  info: 'bg-royal-500',
  warning: 'bg-warning-500',
};

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 max-w-sm">
      {toasts.map(t => {
        const Icon = icons[t.type];
        return (
          <div key={t.id} className={`flex items-start gap-3 ${colors[t.type]} text-white px-4 py-3 rounded-xl shadow-lg animate-slide-in-right`}>
            <Icon className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <p className="text-sm font-medium flex-1">{t.message}</p>
            <button onClick={() => onDismiss(t.id)} className="text-white/80 hover:text-white"><X className="w-4 h-4" /></button>
          </div>
        );
      })}
    </div>,
    document.body
  );
}

let toastId = 0;
export function useToast() {
  // This is a placeholder; actual toast state managed in App
  return {
    show: (type: ToastType, message: string) => ({ id: `t${++toastId}`, type, message }),
  };
}

export function ConfirmDialog({
  open, onClose, onConfirm, title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger,
}: {
  open: boolean; onClose: () => void; onConfirm: () => void; title: string; message: ReactNode;
  confirmLabel?: string; cancelLabel?: string; danger?: boolean;
}) {
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 animate-fade-in">
      <div className="absolute inset-0 bg-navy-950/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl animate-scale-in p-6">
        <h3 className="font-display text-lg font-bold text-navy-900 mb-2">{title}</h3>
        <div className="text-gray-600 text-sm mb-6">{message}</div>
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 rounded-lg text-gray-600 hover:bg-gray-100 font-medium transition">{cancelLabel}</button>
          <button onClick={() => { onConfirm(); onClose(); }} className={`px-4 py-2 rounded-lg text-white font-medium transition ${danger ? 'bg-error-500 hover:bg-error-600' : 'bg-royal-500 hover:bg-royal-600'}`}>{confirmLabel}</button>
        </div>
      </div>
    </div>,
    document.body
  );
}
