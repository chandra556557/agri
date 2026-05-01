import { useState } from "react";
import { CheckCircle2, FileSignature, ShieldOff, Stamp, KeyRound } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { useToast } from "@/components/ui/Toast";
import { api } from "@/api/client";
import type { KemKeypair, SignResponse } from "@/api/types";

const SAMPLE_DOC =
  "APEDA Certificate: KP Organic Turmeric Batch #2024-AP-114 · 12.4 MT · Grade A";

export function SigningPage() {
  const toast = useToast();

  const [keypair, setKeypair] = useState<KemKeypair | null>(null);
  const [genLoading, setGenLoading] = useState(false);

  const [message, setMessage] = useState(SAMPLE_DOC);
  const [signed, setSigned] = useState<SignResponse | null>(null);
  const [signLoading, setSignLoading] = useState(false);

  const [verifyMessage, setVerifyMessage] = useState(SAMPLE_DOC);
  const [verifyResult, setVerifyResult] =
    useState<"idle" | "valid" | "invalid">("idle");
  const [verifyLoading, setVerifyLoading] = useState(false);

  async function generate() {
    setGenLoading(true);
    try {
      const kp = await api.signKeygen();
      setKeypair(kp);
      toast.success("Signing keypair generated", `${kp.public_key_bytes} B public`);
    } catch (e) {
      toast.error("Keygen failed", (e as Error).message);
    } finally {
      setGenLoading(false);
    }
  }

  async function sign() {
    if (!keypair) {
      toast.error("No keypair", "Generate a signing keypair first");
      return;
    }
    if (!message.trim()) return;
    setSignLoading(true);
    try {
      const r = await api.sign(message, keypair.secret_key_hex);
      setSigned(r);
      setVerifyMessage(message);
      setVerifyResult("idle");
      toast.success("Signed", `${r.signature_bytes} B SLH-DSA signature`);
    } catch (e) {
      toast.error("Sign failed", (e as Error).message);
    } finally {
      setSignLoading(false);
    }
  }

  async function verify() {
    if (!signed || !keypair) return;
    setVerifyLoading(true);
    try {
      const r = await api.verify(
        verifyMessage,
        signed.signature_hex,
        keypair.public_key_hex,
      );
      setVerifyResult(r.valid ? "valid" : "invalid");
      if (r.valid) toast.success("Signature valid", "Document is authentic");
      else toast.error("Signature invalid", "Tamper or wrong key detected");
    } catch (e) {
      toast.error("Verify failed", (e as Error).message);
    } finally {
      setVerifyLoading(false);
    }
  }

  function tamper() {
    setVerifyMessage((m) => m.replace("12.4 MT", "99.9 MT"));
    setVerifyResult("idle");
  }

  return (
    <>
      <PageHeader
        eyebrow="Signing"
        title="SLH-DSA hash-based signatures"
        description="NIST FIPS 205. Hash-based — no lattice assumptions. Signatures remain unforgeable even after a CRQC exists."
      />

      <Card
        title="1 · Generate signing keypair"
        description="SLH-DSA / SPHINCS+ inspired — Merkle tree over WOTS+ leaves."
        actions={
          <Button onClick={generate} loading={genLoading}>
            <KeyRound className="h-4 w-4" /> Generate keypair
          </Button>
        }
      >
        {keypair ? (
          <div className="grid gap-3 lg:grid-cols-2">
            <CodeBlock label={`Public key · ${keypair.public_key_bytes} B`} value={keypair.public_key_hex} />
            <CodeBlock label={`Secret key · ${keypair.secret_key_bytes} B`} value={keypair.secret_key_hex} />
          </div>
        ) : (
          <p className="text-xs text-slate-500">No signing keypair yet.</p>
        )}
      </Card>

      <Card
        title="2 · Sign document"
        description="Bind a message to your private signing key. Useful for export documents, batch certificates, audit logs."
      >
        <div className="space-y-3">
          <Textarea
            label="Document content"
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          <Button onClick={sign} loading={signLoading} disabled={!keypair}>
            <FileSignature className="h-4 w-4" /> Sign
          </Button>
        </div>
        {signed && (
          <div className="mt-4 space-y-2">
            <CodeBlock label={`Signature · ${signed.signature_bytes} B`} value={signed.signature_hex} />
            <p className="text-[11px] text-slate-500">
              Hash:{" "}
              <span className="font-mono text-slate-700">{signed.message_hash}</span> ·{" "}
              {signed.algorithm}
            </p>
          </div>
        )}
      </Card>

      <Card
        title="3 · Verify"
        description="Edit the document below and click Verify — tampered content must be rejected."
        actions={
          <Button variant="secondary" size="sm" onClick={tamper} disabled={!signed}>
            <Stamp className="h-3.5 w-3.5" /> Tamper sample
          </Button>
        }
      >
        <div className="space-y-3">
          <Textarea
            label="Message presented to verifier"
            rows={4}
            value={verifyMessage}
            onChange={(e) => {
              setVerifyMessage(e.target.value);
              setVerifyResult("idle");
            }}
          />
          <Input
            label="Public key (hex)"
            value={keypair?.public_key_hex ?? ""}
            readOnly
            className="font-mono text-xs"
          />
          <div className="flex items-center gap-3">
            <Button onClick={verify} loading={verifyLoading} disabled={!signed}>
              Verify signature
            </Button>
            {verifyResult === "valid" && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5" /> Valid
              </span>
            )}
            {verifyResult === "invalid" && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
                <ShieldOff className="h-3.5 w-3.5" /> Invalid — tamper detected
              </span>
            )}
          </div>
        </div>
      </Card>
    </>
  );
}
