import { useState, type FormEvent } from "react";
import { Globe, ScanSearch, ShieldAlert, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { RiskPill } from "@/components/ui/RiskPill";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/Toast";
import { api } from "@/api/client";
import type { ScanReport } from "@/api/types";

function scoreBand(score: number): "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" {
  if (score >= 70) return "CRITICAL";
  if (score >= 40) return "HIGH";
  if (score >= 20) return "MEDIUM";
  return "LOW";
}

export function ScannerPage() {
  const [target, setTarget] = useState("www.kisaanparivar.com");
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<ScanReport | null>(null);
  const toast = useToast();

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!target.trim()) return;
    setLoading(true);
    try {
      const r = await api.scan(target.trim());
      setReport(r);
      toast.success("Scan complete", `${r.target} · risk ${r.quantum_risk_score}/100`);
    } catch (err) {
      toast.error("Scan failed", (err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const band = report ? scoreBand(report.quantum_risk_score) : null;

  return (
    <>
      <PageHeader
        eyebrow="Scanner"
        title="Cryptographic inventory scanner"
        description="Inspect any TLS endpoint for quantum-vulnerable algorithms. Output is mapped to NIST FIPS 203 / 204 / 205 migration paths."
      />

      <Card title="Target" description="Enter a hostname or full URL — port 443 is assumed.">
        <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              id="scan-target"
              label="Hostname or URL"
              placeholder="www.example.com"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              trailing={<Globe className="h-4 w-4 text-slate-400" />}
            />
          </div>
          <Button type="submit" loading={loading}>
            <ScanSearch className="h-4 w-4" /> Run scan
          </Button>
        </form>
      </Card>

      {!report && !loading && (
        <Card padded={false}>
          <div className="p-6">
            <EmptyState
              icon={ShieldCheck}
              title="No scan run yet"
              description="Hit Run scan to inspect TLS version, cipher suite, certificate, and quantum-risk findings."
            />
          </div>
        </Card>
      )}

      {report && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card padded title="Quantum risk score">
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-4xl font-semibold tracking-tight text-slate-900 tabular-nums">
                    {report.quantum_risk_score}
                    <span className="ml-1 text-base font-normal text-slate-400">/100</span>
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{report.risk_label}</p>
                </div>
                {band && <RiskPill level={band} />}
              </div>
            </Card>
            <Card padded title="Transport layer">
              {report.tls ? (
                <dl className="space-y-1.5 text-sm">
                  <Row k="Protocol" v={report.tls.version} />
                  <Row k="Cipher" v={report.tls.cipher_name} mono />
                  <Row k="Cipher bits" v={`${report.tls.cipher_bits}`} />
                  <Row k="TLS risk" v={report.tls.protocol_risk} />
                </dl>
              ) : (
                <p className="text-xs text-slate-500">No TLS data captured.</p>
              )}
            </Card>
            <Card padded title="Certificate">
              {report.cert ? (
                <dl className="space-y-1.5 text-sm">
                  <Row k="CN" v={report.cert.subject?.commonName ?? "—"} />
                  <Row k="Issuer" v={report.cert.issuer?.organizationName ?? "—"} />
                  <Row k="Sig algo" v={report.cert.signature_algorithm || "—"} mono />
                  <Row k="Valid until" v={report.cert.not_after || "—"} />
                </dl>
              ) : (
                <p className="text-xs text-slate-500">Certificate not retrieved.</p>
              )}
            </Card>
          </div>

          <Card
            title={`Findings (${report.findings.length})`}
            description="Algorithms and configurations exposing quantum-attack surface."
          >
            {report.findings.length === 0 ? (
              <EmptyState
                icon={ShieldCheck}
                title="No quantum-vulnerable algorithms detected"
                description="Endpoint already uses post-quantum-friendly transport configuration."
              />
            ) : (
              <div className="overflow-hidden rounded-lg border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Risk</th>
                      <th className="px-3 py-2 font-semibold">Algorithm</th>
                      <th className="px-3 py-2 font-semibold">Location</th>
                      <th className="px-3 py-2 font-semibold">Recommendation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {report.findings.map((f, i) => (
                      <tr key={i}>
                        <td className="px-3 py-2.5">
                          <RiskPill level={f.risk_level} />
                        </td>
                        <td className="px-3 py-2.5 font-mono text-xs text-slate-800">
                          {f.algorithm}
                        </td>
                        <td className="px-3 py-2.5 text-xs text-slate-600">{f.location}</td>
                        <td className="px-3 py-2.5 text-xs text-slate-700">
                          {f.recommendation}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card
            title="Migration recommendations"
            description="Prioritised PQC actions, NIST + India-aligned."
          >
            <ul className="space-y-2.5">
              {report.pqc_recommendations.map((r, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700">
                  <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[10px] font-semibold text-brand-700">
                    {i + 1}
                  </span>
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </Card>

          {report.error && (
            <Card>
              <div className="flex items-start gap-2 text-sm text-rose-700">
                <ShieldAlert className="mt-0.5 h-4 w-4" />
                <span>{report.error}</span>
              </div>
            </Card>
          )}
        </>
      )}
    </>
  );
}

function Row({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-[11px] uppercase tracking-wider text-slate-500">{k}</dt>
      <dd className={`truncate text-right text-slate-800 ${mono ? "font-mono text-xs" : ""}`}>
        {v}
      </dd>
    </div>
  );
}
