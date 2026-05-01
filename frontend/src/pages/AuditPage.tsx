import { useEffect, useState } from "react";
import { AlertTriangle, CalendarClock } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { RiskPill } from "@/components/ui/RiskPill";
import { api } from "@/api/client";
import type { AuditResponse } from "@/api/types";

const PRIORITY_TONE = (p: number) =>
  p === 1 ? "CRITICAL" : p === 2 ? "HIGH" : "MEDIUM";

const SENSITIVITY_TONE = (s: string) => {
  const u = s.toUpperCase();
  if (u.startsWith("HIGH")) return "HIGH";
  if (u.startsWith("MEDIUM")) return "MEDIUM";
  if (u.startsWith("LOW")) return "LOW";
  return "MEDIUM";
};

export function AuditPage() {
  const [data, setData] = useState<AuditResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.audit().then(setData).catch((e: Error) => setError(e.message));
  }, []);

  return (
    <>
      <PageHeader
        eyebrow="Audit"
        title="Kisaan Parivar asset register"
        description="Quantum-risk classification across the KP digital estate, with regulatory deadlines and INR cost estimates."
      />

      {error && (
        <Card>
          <div className="flex items-center gap-2 text-sm text-rose-700">
            <AlertTriangle className="h-4 w-4" />
            {error}
          </div>
        </Card>
      )}

      {data && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card padded title="Organisation">
              <p className="text-xl font-semibold text-slate-900">{data.organization}</p>
              <p className="mt-1 text-xs text-slate-500">Audit · {data.audit_date}</p>
            </Card>
            <Card padded title="Assets assessed">
              <p className="text-3xl font-semibold text-slate-900 tabular-nums">
                {data.total_assets_assessed}
              </p>
              <p className="mt-1 text-xs text-slate-500">Across web, mobile, B2B, IoT, ERP</p>
            </Card>
            <Card padded title="Regulatory deadline">
              <p className="text-sm font-medium text-slate-900">{data.regulatory_deadline}</p>
              <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-500">
                <CalendarClock className="h-3 w-3" /> First scan: {data.first_scan_recommended}
              </p>
            </Card>
          </div>

          <Card title="Asset register" description="Sorted by migration priority.">
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Priority</th>
                    <th className="px-3 py-2 font-semibold">Asset</th>
                    <th className="px-3 py-2 font-semibold">Type</th>
                    <th className="px-3 py-2 font-semibold">Sensitivity</th>
                    <th className="px-3 py-2 font-semibold">Recommended action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {[...data.assets]
                    .sort((a, b) => a.priority - b.priority)
                    .map((a) => (
                      <tr key={a.asset}>
                        <td className="px-3 py-3">
                          <RiskPill level={PRIORITY_TONE(a.priority)}>P{a.priority}</RiskPill>
                        </td>
                        <td className="px-3 py-3 font-medium text-slate-800">{a.asset}</td>
                        <td className="px-3 py-3 text-slate-600">{a.type}</td>
                        <td className="px-3 py-3">
                          <RiskPill level={SENSITIVITY_TONE(a.data_sensitivity)}>
                            {a.data_sensitivity.split("—")[0].trim()}
                          </RiskPill>
                        </td>
                        <td className="px-3 py-3 text-slate-700">{a.recommended_action}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card
            title="Migration cost estimate"
            description="Phased rollout, INR. NQM grant covers up to 50% under DST industry track."
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {Object.entries(data.migration_cost_estimate_inr).map(([k, v]) => (
                <div
                  key={k}
                  className="rounded-lg border border-slate-200 bg-slate-50/60 p-4"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    {k.replace(/_/g, " ")}
                  </p>
                  <p className="mt-1.5 text-sm font-medium text-slate-800">{v}</p>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}
    </>
  );
}
