"""
QuantumShield Agri — Cryptographic Inventory Scanner
Scans SSL/TLS endpoints and API surfaces for quantum-vulnerable algorithms.
"""

import ssl
import socket
import json
import re
from dataclasses import dataclass, field, asdict
from datetime import datetime
from typing import Optional
from urllib.parse import urlparse


# ─── Risk classification ──────────────────────────────────────────────────────

VULNERABLE_ALGORITHMS = {
    "RSA":       {"risk": "CRITICAL", "reason": "Broken by Shor's algorithm. Key sizes up to 4096-bit are vulnerable."},
    "ECDSA":     {"risk": "CRITICAL", "reason": "Elliptic curve discrete log broken by Shor's algorithm."},
    "ECDH":      {"risk": "CRITICAL", "reason": "Key exchange broken by Shor's algorithm."},
    "DSA":       {"risk": "CRITICAL", "reason": "Integer factorization / discrete log — broken by quantum."},
    "DH":        {"risk": "HIGH",     "reason": "Diffie-Hellman key exchange vulnerable to quantum attacks."},
    "RC4":       {"risk": "CRITICAL", "reason": "Classically weak + quantum-vulnerable. Retire immediately."},
    "3DES":      {"risk": "HIGH",     "reason": "Classically deprecated, quantum threat accelerates timeline."},
    "MD5":       {"risk": "HIGH",     "reason": "Hash collision attacks — accelerated by Grover's algorithm."},
    "SHA1":      {"risk": "MEDIUM",   "reason": "Weakened collision resistance under Grover's algorithm."},
}

PQC_SAFE_ALGORITHMS = {
    "ML-KEM":    "NIST FIPS 203 — Kyber lattice-based KEM",
    "ML-DSA":    "NIST FIPS 204 — Dilithium lattice-based signatures",
    "SLH-DSA":   "NIST FIPS 205 — SPHINCS+ hash-based signatures",
    "AES-256":   "Symmetric — safe with doubled key size against Grover",
    "SHA-256":   "Symmetric — marginal Grover weakening, still acceptable",
    "SHA-384":   "Symmetric — recommended post-quantum hash",
    "SHA-512":   "Symmetric — quantum-safe hash",
    "ChaCha20":  "Symmetric — quantum-safe stream cipher",
}

TLS_RISK = {
    "TLSv1": "CRITICAL",
    "TLSv1.1": "CRITICAL",
    "TLSv1.2": "MEDIUM",   # depends on cipher suite
    "TLSv1.3": "LOW",      # forward secrecy, but still uses ECDH
}


@dataclass
class CertificateInfo:
    subject: dict = field(default_factory=dict)
    issuer: dict = field(default_factory=dict)
    not_before: str = ""
    not_after: str = ""
    signature_algorithm: str = ""
    public_key_algorithm: str = ""
    public_key_bits: int = 0
    serial_number: str = ""
    san: list = field(default_factory=list)


@dataclass
class TLSInfo:
    version: str = ""
    cipher_name: str = ""
    cipher_bits: int = 0
    protocol_risk: str = ""


@dataclass
class VulnerabilityFinding:
    location: str       # where found: "certificate", "tls_cipher", "key_exchange"
    algorithm: str
    risk_level: str     # CRITICAL / HIGH / MEDIUM / LOW
    reason: str
    recommendation: str


@dataclass
class ScanResult:
    target: str
    scan_time: str
    reachable: bool
    cert: Optional[CertificateInfo] = None
    tls: Optional[TLSInfo] = None
    findings: list = field(default_factory=list)
    quantum_risk_score: int = 0       # 0–100
    risk_label: str = ""
    pqc_recommendations: list = field(default_factory=list)
    error: str = ""

    def to_dict(self):
        return asdict(self)

    def to_json(self):
        return json.dumps(self.to_dict(), indent=2)


# ─── Scanner ──────────────────────────────────────────────────────────────────

class CryptoScanner:
    def __init__(self, timeout: int = 10):
        self.timeout = timeout

    def scan(self, target: str) -> ScanResult:
        parsed = urlparse(target if "://" in target else f"https://{target}")
        hostname = parsed.hostname or target
        port = parsed.port or (443 if parsed.scheme in ("https", "") else 80)

        result = ScanResult(
            target=target,
            scan_time=datetime.utcnow().isoformat() + "Z",
            reachable=False,
        )

        try:
            ctx = ssl.create_default_context()
            ctx.check_hostname = False
            ctx.verify_mode = ssl.CERT_NONE

            with socket.create_connection((hostname, port), timeout=self.timeout) as sock:
                with ctx.wrap_socket(sock, server_hostname=hostname) as ssock:
                    result.reachable = True

                    # TLS info
                    cipher = ssock.cipher()
                    tls_version = ssock.version() or ""
                    result.tls = TLSInfo(
                        version=tls_version,
                        cipher_name=cipher[0] if cipher else "",
                        cipher_bits=cipher[2] if cipher and len(cipher) > 2 else 0,
                        protocol_risk=TLS_RISK.get(tls_version, "UNKNOWN"),
                    )

                    # Certificate info
                    cert_der = ssock.getpeercert(binary_form=True)
                    cert_dict = ssock.getpeercert()
                    if cert_dict:
                        result.cert = self._parse_cert(cert_dict)

            # Analyse findings
            result.findings = self._analyse(result)
            result.quantum_risk_score = self._score(result.findings)
            result.risk_label = self._label(result.quantum_risk_score)
            result.pqc_recommendations = self._recommendations(result)

        except ConnectionRefusedError:
            result.error = f"Connection refused on {hostname}:{port}"
        except socket.timeout:
            result.error = f"Timeout reaching {hostname}:{port}"
        except Exception as e:
            result.error = str(e)

        return result

    def _parse_cert(self, cert_dict: dict) -> CertificateInfo:
        info = CertificateInfo()
        try:
            info.subject = dict(x[0] for x in cert_dict.get("subject", []))
            info.issuer = dict(x[0] for x in cert_dict.get("issuer", []))
            info.not_before = cert_dict.get("notBefore", "")
            info.not_after = cert_dict.get("notAfter", "")
            info.serial_number = str(cert_dict.get("serialNumber", ""))
            san_raw = cert_dict.get("subjectAltName", [])
            info.san = [v for _, v in san_raw]

            # Python ssl gives us the signature algorithm via the cipher;
            # we infer public key type from issuer/subject strings
            sig_algo = cert_dict.get("signatureAlgorithm", "")
            if not sig_algo:
                # Infer from common patterns
                issuer_str = str(info.issuer)
                if "EC" in issuer_str or "ECDSA" in issuer_str:
                    sig_algo = "ECDSA"
                else:
                    sig_algo = "RSA"  # most common default
            info.signature_algorithm = sig_algo
        except Exception:
            pass
        return info

    def _analyse(self, result: ScanResult) -> list[VulnerabilityFinding]:
        findings = []

        # Check TLS version
        if result.tls:
            v = result.tls.version
            if TLS_RISK.get(v) in ("CRITICAL", "HIGH"):
                findings.append(VulnerabilityFinding(
                    location="tls_version",
                    algorithm=v,
                    risk_level=TLS_RISK.get(v, "HIGH"),
                    reason=f"{v} is deprecated and accelerates quantum attack surface.",
                    recommendation="Upgrade to TLS 1.3 with PQC hybrid cipher suites (X25519Kyber768).",
                ))

            # Check cipher
            cipher = result.tls.cipher_name.upper()
            for algo, meta in VULNERABLE_ALGORITHMS.items():
                if algo in cipher:
                    findings.append(VulnerabilityFinding(
                        location="tls_cipher",
                        algorithm=algo,
                        risk_level=meta["risk"],
                        reason=meta["reason"],
                        recommendation=f"Replace {algo} with ML-KEM (FIPS 203) in TLS cipher suite.",
                    ))

        # Check certificate
        if result.cert:
            sig = result.cert.signature_algorithm.upper()
            for algo, meta in VULNERABLE_ALGORITHMS.items():
                if algo in sig:
                    findings.append(VulnerabilityFinding(
                        location="certificate_signature",
                        algorithm=algo,
                        risk_level=meta["risk"],
                        reason=meta["reason"],
                        recommendation=f"Reissue certificate with ML-DSA (FIPS 204) signature.",
                    ))

        # Check expiry proximity (certs expiring >2 years = must be PQC by renewal)
        if result.cert and result.cert.not_after:
            try:
                expiry = datetime.strptime(result.cert.not_after, "%b %d %H:%M:%S %Y %Z")
                days_left = (expiry - datetime.utcnow()).days
                if days_left < 90:
                    findings.append(VulnerabilityFinding(
                        location="certificate_expiry",
                        algorithm="N/A",
                        risk_level="HIGH",
                        reason=f"Certificate expires in {days_left} days — ideal moment to migrate to PQC cert.",
                        recommendation="Issue a hybrid PQC + classical certificate using ML-DSA.",
                    ))
            except ValueError:
                pass

        return findings

    def _score(self, findings: list[VulnerabilityFinding]) -> int:
        if not findings:
            return 10  # clean
        weights = {"CRITICAL": 30, "HIGH": 20, "MEDIUM": 10, "LOW": 5}
        score = sum(weights.get(f.risk_level, 0) for f in findings)
        return min(score, 100)

    def _label(self, score: int) -> str:
        if score >= 70:
            return "CRITICAL — Immediate PQC migration required"
        if score >= 40:
            return "HIGH — PQC migration within 12 months"
        if score >= 20:
            return "MEDIUM — PQC migration within 24 months"
        return "LOW — Monitor and plan migration"

    def _recommendations(self, result: ScanResult) -> list[str]:
        recs = []
        levels = {f.risk_level for f in result.findings}
        if "CRITICAL" in levels or "HIGH" in levels:
            recs.append("Deploy hybrid TLS: X25519Kyber768 (classical + PQC key exchange in one handshake)")
            recs.append("Reissue all TLS certificates with ML-DSA (FIPS 204) signatures by next renewal")
            recs.append("Implement quantum-safe API authentication using ML-DSA signed JWT tokens")
        recs.append("Encrypt all farmer PII and transaction data with AES-256-GCM at rest")
        recs.append("Rotate to SHA-384+ for all HMAC and data integrity signatures")
        recs.append("Adopt NIST FIPS 203/204/205 via liboqs library in your application stack")
        recs.append("Register for India CERT-In quantum readiness advisory and DST NQM pilot programs")
        return recs
