import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  ShieldCheck,
  KeyRound,
  PenLine,
  ClipboardList,
  Activity,
  ShieldHalf,
} from "lucide-react";
import { cn } from "@/lib/cn";

const NAV = [
  { to: "/",          label: "Dashboard", icon: LayoutDashboard },
  { to: "/scanner",   label: "Scanner",   icon: ShieldCheck },
  { to: "/pqc-lab",   label: "PQC Lab",   icon: KeyRound },
  { to: "/signing",   label: "Signing",   icon: PenLine },
  { to: "/audit",     label: "KP Audit",  icon: ClipboardList },
  { to: "/benchmark", label: "Benchmark", icon: Activity },
];

export function Sidebar() {
  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white md:flex">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-800 text-white shadow-md">
          <ShieldHalf className="h-5 w-5" />
        </div>
        <div className="leading-tight">
          <p className="text-sm font-semibold text-slate-900">QuantumShield</p>
          <p className="text-[11px] text-slate-500">Agri · v1.0</p>
        </div>
      </div>

      <nav className="mt-2 flex-1 space-y-0.5 px-3">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-brand-50 text-brand-700"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={cn(
                    "h-4.5 w-4.5 shrink-0",
                    isActive ? "text-brand-600" : "text-slate-400 group-hover:text-slate-600",
                  )}
                />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="px-5 py-5">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Standards
          </p>
          <p className="mt-1 text-[11px] leading-4 text-slate-600">
            NIST FIPS 203 / 204 / 205 · India DPDPA 2023 · CERT-In
          </p>
        </div>
      </div>
    </aside>
  );
}
