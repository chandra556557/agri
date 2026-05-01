import { useState } from "react";
import { Activity, Cpu } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { api } from "@/api/client";
import type { BenchmarkResponse } from "@/api/types";

export function BenchmarkPage() {
  const toast = useToast();
  const [data, setData] = useState<BenchmarkResponse | null>(null);
  const [loading, setLoading] = useState(false);

  async function run() {
    setLoading(true);
    try {
      const r = await api.benchmark();
      setData(r);
      toast.success("Benchmark complete", "ML-KEM vs RSA-2048");
    } catch (e) {
      toast.error("Benchmark failed", (e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const pqcKeygen = data?.pqc_ml_kem_512.keygen_ms ?? null;
  const rsaKeygen = data?.classical_rsa_2048.keygen_ms ?? null;
  const ratio =
    pqcKeygen != null && rsaKeygen != null && pqcKeygen > 0
      ? rsaKeygen / pqcKeygen
      : null;

  return (
    <>
      <PageHeader
        eyebrow="Benchmark"
        title="PQC vs classical performance"
        description="Compare ML-KEM-512 (FIPS 203 demo) against RSA-2048 on this host."
        actions={
          <Button onClick={run} loading={loading}>
            <Activity className="h-4 w-4" /> Run benchmark
          </Button>
        }
      />

      {!data ? (
        <Card padded>
          <div className="flex flex-col items-start gap-2 text-sm text-slate-600">
            <p>
              No data yet. Click <span className="font-medium text-slate-800">Run benchmark</span>{" "}
              to measure keygen and encapsulation latency.
            </p>
            <p className="text-xs text-slate-500">
              RSA-2048 keygen iterates 10 times — expect a few seconds.
            </p>
          </div>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card padded title="ML-KEM-512 (FIPS 203 demo)">
              <ul className="space-y-2 text-sm">
                <Row k="Keygen" v={`${data.pqc_ml_kem_512.keygen_ms} ms`} />
                <Row k="Encapsulate" v={`${data.pqc_ml_kem_512.encapsulate_ms} ms`} />
                <Row k="Decapsulate" v={`${data.pqc_ml_kem_512.decapsulate_ms} ms`} />
                <Row k="Public key" v={`${data.pqc_ml_kem_512.public_key_bytes} B`} />
                <Row k="Secret key" v={`${data.pqc_ml_kem_512.secret_key_bytes} B`} />
                <Row k="Ciphertext" v={`${data.pqc_ml_kem_512.ciphertext_bytes} B`} />
              </ul>
              <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                <Cpu className="h-3 w-3" /> Quantum-safe
              </p>
            </Card>

            <Card padded title="RSA-2048 (classical, vulnerable)">
              <ul className="space-y-2 text-sm">
                <Row k="Keygen" v={`${data.classical_rsa_2048.keygen_ms} ms`} />
                <Row k="Encrypt" v={`${data.classical_rsa_2048.encrypt_ms} ms`} />
                <Row k="Public key" v={`${data.classical_rsa_2048.public_key_bytes} B`} />
              </ul>
              <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
                Quantum-vulnerable (Shor)
              </p>
            </Card>
          </div>

          <Card title="Verdict">
            <p className="text-sm text-slate-700">{data.verdict}</p>
            {ratio != null && (
              <p className="mt-2 text-xs text-slate-500">
                ML-KEM keygen is{" "}
                <span className="font-semibold text-brand-700">
                  {ratio.toFixed(1)}×
                </span>{" "}
                faster than RSA-2048 keygen on this host.
              </p>
            )}
          </Card>
        </>
      )}
    </>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <li className="flex items-baseline justify-between gap-3 border-b border-slate-100 pb-1.5 last:border-b-0">
      <span className="text-[11px] uppercase tracking-wider text-slate-500">{k}</span>
      <span className="font-mono text-xs text-slate-800 tabular-nums">{v}</span>
    </li>
  );
}
