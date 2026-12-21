import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

type Undo = (() => void) | null;
type Show = (text: string, undo?: Undo) => void;

const ToastContext = createContext<Show>(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ text: string; undo: Undo } | null>(null);
  const timer = useRef<number>(0);

  const show = useCallback<Show>((text, undo = null) => {
    setToast({ text, undo });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), 6000);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast && (
        <div className="toast" role="status">
          <span>{toast.text}</span>
          {toast.undo && <button onClick={() => { const u = toast.undo; setToast(null); u?.(); }}>تراجع</button>}
        </div>
      )}
    </ToastContext.Provider>
  );
}
