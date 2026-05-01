import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { ChevronRight, Globe2 } from "lucide-react";

const TITLES: Record<string, string> = {
  "/":          "Dashboard",
  "/scanner":   "Cryptographic Scanner",
  "/pqc-lab":   "PQC Lab",
  "/signing":   "Document Signing",
  "/audit":     "Kisaan Parivar Audit",
  "/benchmark": "PQC Benchmark",
};

export function TopBar() {
  const { pathname } = useLocation();
  const title = TITLES[pathname] ?? "QuantumShield Agri";
  const [online, setOnline] = useState<"checking" | "ok" | "down">("checking");

  useEffect(() => {
    let alive = true;
    fetch("/kp/audit", { method: "GET" })
      .then((r) => alive && setOnline(r.ok ? "ok" : "down"))
      .catch(() => alive && setOnline("down"));
    return () => {
      alive = false;
    };
  }, []);

  const dot =
    online === "ok"
      ? "bg-emerald-500"
      : online === "down"
        ? "bg-rose-500"
        : "bg-amber-500 animate-pulse";

  return (
    <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-slate-200 bg-white/80 px-6 backdrop-blur">
      <nav className="flex items-center gap-1.5 text-sm">
        <span className="text-slate-400">QuantumShield</span>
        <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
        <span className="font-medium text-slate-800">{title}</span>
      </nav>

      <div className="flex items-center gap-3">
        <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-600 md:flex">
          <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
          <span className="font-medium">
            {online === "ok" ? "API online" : online === "down" ? "API unreachable" : "Checking…"}
          </span>
        </div>
        <div className="hidden items-center gap-2 rounded-full bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-100 md:flex">
          <Globe2 className="h-3 w-3" />
          Hyderabad · IN
        </div>
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-[11px] font-semibold text-white">
          KP
        </div>
      </div>
    </header>
  );
}
