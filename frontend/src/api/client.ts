import type {
  AuditResponse,
  BenchmarkResponse,
  DecryptResponse,
  EncryptedPayload,
  KemKeypair,
  ScanReport,
  SignResponse,
  VerifyResponse,
} from "./types";

const BASE = "";

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(BASE + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    let detail: string = res.statusText;
    try {
      const j = await res.json();
      detail = j.detail ?? JSON.stringify(j);
    } catch {
      /* ignore */
    }
    throw new Error(`${res.status} ${detail}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  scan: (target: string, org_name = "Kisaan Parivar") =>
    request<ScanReport>("POST", "/scan", { target, org_name }),

  scanText: (target: string, org_name = "Kisaan Parivar") =>
    request<{ report: string; risk_score: number }>("POST", "/scan/report/text", {
      target,
      org_name,
    }),

  kemKeygen: () => request<KemKeypair>("GET", "/pqc/keygen"),

  encrypt: (plaintext: string, public_key_hex: string) =>
    request<EncryptedPayload>("POST", "/pqc/encrypt", { plaintext, public_key_hex }),

  decrypt: (encrypted: EncryptedPayload, secret_key_hex: string) =>
    request<DecryptResponse>("POST", "/pqc/decrypt", { encrypted, secret_key_hex }),

  signKeygen: () => request<KemKeypair>("GET", "/pqc/sign/keygen"),

  sign: (message: string, secret_key_hex: string) =>
    request<SignResponse>("POST", "/pqc/sign", { message, secret_key_hex }),

  verify: (message: string, signature_hex: string, public_key_hex: string) =>
    request<VerifyResponse>("POST", "/pqc/verify", {
      message,
      signature_hex,
      public_key_hex,
    }),

  benchmark: () => request<BenchmarkResponse>("GET", "/pqc/benchmark"),

  audit: () => request<AuditResponse>("GET", "/kp/audit"),
};
