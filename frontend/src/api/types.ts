export type RiskLevel = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

export interface CertificateInfo {
  subject: Record<string, string>;
  issuer: Record<string, string>;
  not_before: string;
  not_after: string;
  signature_algorithm: string;
  public_key_algorithm: string;
  public_key_bits: number;
  serial_number: string;
  san: string[];
}

export interface TLSInfo {
  version: string;
  cipher_name: string;
  cipher_bits: number;
  protocol_risk: string;
}

export interface VulnerabilityFinding {
  location: string;
  algorithm: string;
  risk_level: RiskLevel | string;
  reason: string;
  recommendation: string;
}

export interface ScanReport {
  target: string;
  scan_time: string;
  reachable: boolean;
  cert: CertificateInfo | null;
  tls: TLSInfo | null;
  findings: VulnerabilityFinding[];
  quantum_risk_score: number;
  risk_label: string;
  pqc_recommendations: string[];
  error: string;
  organization: string;
  regulatory_frameworks: string[];
  generated_by: string;
}

export interface KemKeypair {
  algorithm: string;
  public_key_hex: string;
  secret_key_hex: string;
  public_key_bytes: number;
  secret_key_bytes: number;
  keygen_ms: number;
  note?: string;
}

export interface EncryptedPayload {
  kem_ciphertext: string;
  iv: string;
  tag: string;
  ciphertext: string;
  algorithm: string;
  plaintext_bytes?: number;
  ciphertext_bytes?: number;
}

export interface DecryptResponse {
  plaintext: string;
  status: string;
}

export interface SignResponse {
  algorithm: string;
  message_hash: string;
  signature_hex: string;
  signature_bytes: number;
}

export interface VerifyResponse {
  valid: boolean;
  algorithm: string;
  message_hash: string;
}

export interface BenchmarkResponse {
  pqc_ml_kem_512: {
    algorithm: string;
    keygen_ms: number;
    encapsulate_ms: number;
    decapsulate_ms: number;
    public_key_bytes: number;
    secret_key_bytes: number;
    ciphertext_bytes: number;
    shared_secret_bytes: number;
  };
  classical_rsa_2048: {
    algorithm: string;
    keygen_ms: number;
    encrypt_ms: number;
    public_key_bytes: number;
    quantum_safe: boolean;
  };
  verdict: string;
}

export interface AuditAsset {
  asset: string;
  type: string;
  data_sensitivity: string;
  current_risk: string;
  priority: number;
  recommended_action: string;
}

export interface AuditResponse {
  organization: string;
  audit_date: string;
  total_assets_assessed: number;
  assets: AuditAsset[];
  migration_cost_estimate_inr: Record<string, string>;
  regulatory_deadline: string;
  first_scan_recommended: string;
}
