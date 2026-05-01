import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ClipboardList,
  Cpu,
  KeyRound,
  ShieldCheck,
  ShieldAlert,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { Button } from "@/components/ui/Button";
import { RiskPill } from "@/components/ui/RiskPill";
import { api } from "@/api/client";
import type { AuditResponse } from "@/api/types";

const PRIORITY_TONE = (p: number) =>
  p === 1 ? "CRITICAL" : p === 2 ? "HIGH" : "MEDIUM";

export function DashboardPage() {
  const [audit, setAudit] = useState<AuditResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .audit()
      .then(setAudit)
      .catch((e: Error) => setError(e.message));
  }, []);

  const p1Count = audit?.assets.filter((a) => a.priority === 1).length ?? 0;
  const totalAssets = audit?.assets.length ?? 0;

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title="QuantumShield Agri"
        description="Quantum-safe cryptography readiness for Kisaan Parivar Ltd. Inventory, scan, and migrate to NIST FIPS 203 / 204 / 205 standards."
        actions={
          <>
            <Link to="/scanner">
              <Button variant="secondary" size="md">
                <ShieldCheck className="h-4 w-4" /> New Scan
              </Button>
            </Link>
            <Link to="/pqc-lab">
              <Button size="md">
                <KeyRound className="h-4 w-4" /> Generate Keys
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Quantum Risk"
          value="10/100"
          hint="kisaanparivar.com — TLS 1.3"
          icon={ShieldCheck}
          tone="success"
        />
        <StatCard
          label="P1 Assets"
          value={p1Count}
          hint="0–6 month migration window"
          icon={ShieldAlert}
          tone="danger"
        />
        <StatCard
          label="Assets Audited"
          value={totalAssets}
          hint="Across 6 KP digital surfaces"
          icon={ClipboardList}
          tone="brand"
        />
        <StatCard
          label="ML-KEM Keygen"
          value="0.28 ms"
          hint="50-run avg, demo engine"
          icon={Cpu}
          tone="default"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card
          className="lg:col-span-2"
          title="Asset risk register"
          description="Top quantum-risk surfaces in the Kisaan Parivar estate."
          actions={
            <Link to="/audit">
              <Button variant="ghost" size="sm">
                View all
              </Button>
            </Link>
          }
        >
          {error ? (
            <div className="flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
              <AlertTriangle className="h-4 w-4" />
              <span>Could not reach API: {error}</span>
            </div>
          ) : !audit ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-9 animate-pulse rounded bg-slate-100" />
              ))}
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Asset</th>
                    <th className="px-3 py-2 font-semibold">Type</th>
                    <th className="px-3 py-2 font-semibold">Priority</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {audit.assets.slice(0, 5).map((a) => (
                    <tr key={a.asset}>
                      <td className="px-3 py-2.5 font-medium text-slate-800">{a.asset}</td>
                      <td className="px-3 py-2.5 text-slate-600">{a.type}</td>
                      <td className="px-3 py-2.5">
                        <RiskPill level={PRIORITY_TONE(a.priority)}>
                          P{a.priority}
                        </RiskPill>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card title="Standards alignment" description="NIST + India regulatory coverage.">
          <ul className="space-y-3 text-sm">
            {[
              ["FIPS 203", "ML-KEM (Kyber) — KEM"],
              ["FIPS 204", "ML-DSA (Dilithium) — Signature"],
              ["FIPS 205", "SLH-DSA (SPHINCS+) — Signature"],
              ["DPDPA 2023", "Personal data protection"],
              ["CERT-In", "Crypto hygiene + reporting"],
            ].map(([k, v]) => (
              <li key={k} className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-5 min-w-[3.5rem] items-center justify-center rounded-md bg-brand-50 px-1.5 text-[10px] font-semibold text-brand-700 ring-1 ring-inset ring-brand-200">
                  {k}
                </span>
                <span className="text-slate-600">{v}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
