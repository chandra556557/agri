import { useState } from "react";
import { KeyRound, Lock, Unlock, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { useToast } from "@/components/ui/Toast";
import { api } from "@/api/client";
import type { EncryptedPayload, KemKeypair } from "@/api/types";

const SAMPLE_PII = JSON.stringify(
  {
    farmer_id: "KP-AP-2024-08841",
    name: "Venkata Ravi Kumar",
    aadhaar_last4: "7823",
    land_acres: 4.5,
    crop: "Organic Turmeric",
    village: "Nidadavole, West Godavari, AP",
  },
  null,
  2,
);

export function PQCLabPage() {
  const toast = useToast();

  const [keypair, setKeypair] = useState<KemKeypair | null>(null);
  const [genLoading, setGenLoading] = useState(false);

  const [plaintext, setPlaintext] = useState(SAMPLE_PII);
  const [pkHex, setPkHex] = useState("");
  const [encrypted, setEncrypted] = useState<EncryptedPayload | null>(null);
  const [encLoading, setEncLoading] = useState(false);

  const [skHex, setSkHex] = useState("");
  const [decrypted, setDecrypted] = useState<string | null>(null);
  const [decLoading, setDecLoading] = useState(false);

  async function generate() {
    setGenLoading(true);
    try {
      const kp = await api.kemKeygen();
      setKeypair(kp);
      setPkHex(kp.public_key_hex);
      setSkHex(kp.secret_key_hex);
      toast.success("Keypair generated", `${kp.public_key_bytes} B public · ${kp.keygen_ms} ms`);
    } catch (e) {
      toast.error("Keygen failed", (e as Error).message);
    } finally {
      setGenLoading(false);
    }
  }

  async function encrypt() {
    if (!plaintext.trim() || !pkHex.trim()) {
      toast.error("Missing inputs", "Plaintext and public key are required");
      return;
    }
    setEncLoading(true);
    try {
      const r = await api.encrypt(plaintext, pkHex.trim());
      setEncrypted(r);
      toast.success("Encrypted", r.algorithm);
    } catch (e) {
      toast.error("Encryption failed", (e as Error).message);
    } finally {
      setEncLoading(false);
    }
  }

  async function decrypt() {
    if (!encrypted || !skHex.trim()) {
      toast.error("Missing inputs", "Run encrypt first and provide a secret key");
      return;
    }
    setDecLoading(true);
    try {
      const r = await api.decrypt(encrypted, skHex.trim());
      setDecrypted(r.plaintext);
      toast.success("Decrypted", "Plaintext recovered");
    } catch (e) {
      toast.error("Decryption failed", (e as Error).message);
    } finally {
      setDecLoading(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="PQC Lab"
        title="Hybrid encryption: ML-KEM + AES-256-GCM"
        description="Generate a quantum-safe keypair, encrypt PII with NIST-recommended hybrid scheme, and decrypt to verify integrity."
      />

      <Card
        title="1 · Generate ML-KEM-512 keypair"
        description="NIST FIPS 203 / CRYSTALS-Kyber. Demo engine — swap to liboqs for production."
        actions={
          <Button onClick={generate} loading={genLoading}>
            <KeyRound className="h-4 w-4" /> Generate keypair
          </Button>
        }
      >
        {keypair ? (
          <div className="grid gap-3 lg:grid-cols-2">
            <CodeBlock label={`Public key · ${keypair.public_key_bytes} bytes`} value={keypair.public_key_hex} />
            <CodeBlock label={`Secret key · ${keypair.secret_key_bytes} bytes`} value={keypair.secret_key_hex} />
            <p className="lg:col-span-2 text-[11px] text-slate-500">
              Generated in {keypair.keygen_ms} ms ·{" "}
              <span className="font-medium text-slate-700">{keypair.algorithm}</span>
            </p>
          </div>
        ) : (
          <p className="text-xs text-slate-500">No keypair generated yet.</p>
        )}
      </Card>

      <Card
        title="2 · Encrypt"
        description="Plaintext is encrypted with a fresh ML-KEM shared secret derived through SHA3-256, sealed with AES-256-GCM."
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <Textarea
            label="Plaintext"
            rows={9}
            value={plaintext}
            onChange={(e) => setPlaintext(e.target.value)}
            className="font-mono text-xs"
          />
          <div className="space-y-3">
            <Input
              label="Public key (hex)"
              placeholder="paste pk_hex here"
              value={pkHex}
              onChange={(e) => setPkHex(e.target.value)}
              className="font-mono text-xs"
            />
            <Button onClick={encrypt} loading={encLoading} className="w-full sm:w-auto">
              <Lock className="h-4 w-4" /> Encrypt
            </Button>
          </div>
        </div>
        {encrypted && (
          <div className="mt-4 grid gap-3 lg:grid-cols-2">
            <CodeBlock label="KEM ciphertext" value={encrypted.kem_ciphertext} />
            <CodeBlock label="IV (96-bit nonce)" value={encrypted.iv} />
            <CodeBlock label="GCM tag (128-bit)" value={encrypted.tag} />
            <CodeBlock label="Ciphertext" value={encrypted.ciphertext} />
            <p className="lg:col-span-2 inline-flex items-center gap-1.5 text-[11px] text-slate-500">
              <Sparkles className="h-3 w-3 text-brand-500" />
              {encrypted.algorithm}
            </p>
          </div>
        )}
      </Card>

      <Card
        title="3 · Decrypt"
        description="Decapsulate the shared secret with the secret key and unseal the AES-GCM ciphertext."
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <Input
            label="Secret key (hex)"
            placeholder="paste sk_hex here"
            value={skHex}
            onChange={(e) => setSkHex(e.target.value)}
            className="font-mono text-xs"
          />
          <Button onClick={decrypt} loading={decLoading} disabled={!encrypted} className="w-full sm:w-auto">
            <Unlock className="h-4 w-4" /> Decrypt
          </Button>
        </div>
        {decrypted && (
          <div className="mt-4">
            <CodeBlock label="Recovered plaintext" value={decrypted} truncate={false} />
          </div>
        )}
      </Card>
    </>
  );
}
