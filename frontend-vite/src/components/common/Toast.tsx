import { createContext, useCallback, useContext, useRef, useState } from "react";
import { X, CheckCircle2, AlertTriangle, Info } from "lucide-react";

type ToastType = "info" | "success" | "warning" | "error";
interface ToastItem { id: number; message: string; type: ToastType }
interface ToastCtx { show: (message: string, type?: ToastType) => void }

const ToastContext = createContext<ToastCtx>({ show: () => {} });

export function useToast() { return useContext(ToastContext); }

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const counter = useRef(0);

  const show = useCallback((message: string, type: ToastType = "info") => {
    const id = ++counter.current;
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);

  const dismiss = (id: number) => setToasts((t) => t.filter((x) => x.id !== id));

  const icons: Record<ToastType, React.ReactNode> = {
    info:    <Info className="size-4 text-[var(--aws-blue)] shrink-0" />,
    success: <CheckCircle2 className="size-4 text-[var(--aws-success)] shrink-0" />,
    warning: <AlertTriangle className="size-4 text-[var(--aws-warning)] shrink-0" />,
    error:   <AlertTriangle className="size-4 text-[var(--aws-danger)] shrink-0" />,
  };

  const borders: Record<ToastType, string> = {
    info:    "border-l-[var(--aws-blue)]",
    success: "border-l-[var(--aws-success)]",
    warning: "border-l-[var(--aws-warning)]",
    error:   "border-l-[var(--aws-danger)]",
  };

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[200] flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div key={t.id}
               className={`pointer-events-auto flex items-start gap-3 bg-white border border-[var(--aws-border)] border-l-4 ${borders[t.type]} rounded shadow-lg px-4 py-3 text-sm text-[var(--aws-navy)] max-w-sm animate-[fadeInUp_0.2s_ease]`}>
            {icons[t.type]}
            <span className="flex-1 leading-snug">{t.message}</span>
            <button onClick={() => dismiss(t.id)} className="text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)] shrink-0 ml-1">
              <X className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
