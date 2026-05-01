import { cn } from "@/lib/cn";

type Level = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | string;

const STYLES: Record<string, string> = {
  CRITICAL: "bg-rose-50 text-rose-700 ring-rose-600/20",
  HIGH:     "bg-amber-50 text-amber-700 ring-amber-600/20",
  MEDIUM:   "bg-yellow-50 text-yellow-700 ring-yellow-600/20",
  LOW:      "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  UNKNOWN:  "bg-slate-50 text-slate-600 ring-slate-500/20",
};

const DOT: Record<string, string> = {
  CRITICAL: "bg-rose-500",
  HIGH:     "bg-amber-500",
  MEDIUM:   "bg-yellow-500",
  LOW:      "bg-emerald-500",
  UNKNOWN:  "bg-slate-400",
};

export function RiskPill({
  level,
  children,
  className,
}: {
  level: Level;
  children?: React.ReactNode;
  className?: string;
}) {
  const key = ["CRITICAL", "HIGH", "MEDIUM", "LOW"].includes(level)
    ? level
    : "UNKNOWN";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ring-1 ring-inset",
        STYLES[key],
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", DOT[key])} />
      {children ?? level}
    </span>
  );
}
