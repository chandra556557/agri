import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from "lucide-react";
import { cn } from "@/lib/cn";

type Tone = "success" | "error" | "warning" | "info";
interface ToastItem {
  id: number;
  tone: Tone;
  title: string;
  message?: string;
}

interface ToastApi {
  push: (t: Omit<ToastItem, "id">) => void;
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
}

const Ctx = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id: number) => {
    setItems((xs) => xs.filter((x) => x.id !== id));
  }, []);

  const push = useCallback<ToastApi["push"]>(
    (t) => {
      const id = ++idRef.current;
      setItems((xs) => [...xs, { ...t, id }]);
      window.setTimeout(() => dismiss(id), 4500);
    },
    [dismiss],
  );

  const api = useMemo<ToastApi>(
    () => ({
      push,
      success: (title, message) => push({ tone: "success", title, message }),
      error:   (title, message) => push({ tone: "error",   title, message }),
      info:    (title, message) => push({ tone: "info",    title, message }),
    }),
    [push],
  );

  return (
    <Ctx.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-0 z-50 flex flex-col items-end gap-2 p-4 sm:p-6">
        {items.map((t) => (
          <ToastView key={t.id} item={t} onClose={() => dismiss(t.id)} />
        ))}
      </div>
    </Ctx.Provider>
  );
}

const TONES: Record<Tone, { icon: typeof CheckCircle2; ring: string; bg: string; text: string }> = {
  success: { icon: CheckCircle2,   ring: "ring-emerald-200", bg: "bg-emerald-50", text: "text-emerald-700" },
  error:   { icon: XCircle,        ring: "ring-rose-200",    bg: "bg-rose-50",    text: "text-rose-700" },
  warning: { icon: AlertTriangle,  ring: "ring-amber-200",   bg: "bg-amber-50",   text: "text-amber-700" },
  info:    { icon: Info,           ring: "ring-brand-200",   bg: "bg-brand-50",   text: "text-brand-700" },
};

function ToastView({ item, onClose }: { item: ToastItem; onClose: () => void }) {
  const tone = TONES[item.tone];
  const Icon = tone.icon;
  return (
    <div
      className={cn(
        "pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl bg-white p-3 shadow-lg ring-1",
        tone.ring,
      )}
    >
      <div className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", tone.bg, tone.text)}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-900">{item.title}</p>
        {item.message && (
          <p className="mt-0.5 break-words text-xs text-slate-600">{item.message}</p>
        )}
      </div>
      <button
        type="button"
        onClick={onClose}
        className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function useToast() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}
