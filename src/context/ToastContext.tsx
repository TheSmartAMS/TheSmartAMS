import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { ToastContainer, type Toast, type ToastType } from '@/components/ui/Toast';

interface ToastCtx {
  show: (type: ToastType, message: string) => void;
}

const Ctx = createContext<ToastCtx>({ show: () => {} });

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const show = useCallback((type: ToastType, message: string) => {
    const id = `t${Date.now()}_${Math.random()}`;
    setToasts(prev => [...prev, { id, type, message }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
  }, []);
  const dismiss = useCallback((id: string) => setToasts(prev => prev.filter(t => t.id !== id)), []);
  return (
    <Ctx.Provider value={{ show }}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismiss} />
    </Ctx.Provider>
  );
}

export function useToast() { return useContext(Ctx); }
