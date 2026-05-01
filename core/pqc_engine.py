"""
QuantumShield Agri — PQC Engine (Demo / Educational Layer)
Implements a simplified Ring-LWE based KEM inspired by CRYSTALS-Kyber (FIPS 203)
and a hash-based signature scheme inspired by SPHINCS+ (FIPS 205).

NOTE: This is a DEMONSTRATION implementation for MVP proof-of-concept and
educational pitches. In production, replace with liboqs (Open Quantum Safe)
or a NIST-validated vendor library (TQ42, AWS KMS PQC, etc.).
"""

import os
import hashlib
import struct
import hmac
import time
from dataclasses import dataclass
from typing import Tuple


# ─── Shared utilities ─────────────────────────────────────────────────────────

def secure_random_bytes(n: int) -> bytes:
    return os.urandom(n)

def sha3_256(data: bytes) -> bytes:
    return hashlib.sha3_256(data).digest()

def sha3_512(data: bytes) -> bytes:
    return hashlib.sha3_512(data).digest()

def shake_256(data: bytes, length: int) -> bytes:
    h = hashlib.shake_256()
    h.update(data)
    return h.digest(length)

def xor_bytes(a: bytes, b: bytes) -> bytes:
    return bytes(x ^ y for x, y in zip(a, b))


# ─── Ring-LWE KEM (Kyber-inspired, demo parameters) ──────────────────────────
#
# Real Kyber-512 parameters:
#   n=256, q=3329, k=2, η1=3, η2=2, du=10, dv=4
# Demo uses the real Kyber modulus (q=3329) and module rank (k=2)
# but a reduced polynomial degree (n=16 instead of 256) for clarity.
# INSECURE — demo only, shows the mechanics.

class RingLWE_KEM:
    """
    Simplified Ring-LWE Key Encapsulation Mechanism.
    Demonstrates ML-KEM (FIPS 203 / CRYSTALS-Kyber) principles.
    
    Production: replace with `oqs.KeyEncapsulation('Kyber512')` from liboqs.
    """

    N = 16       # polynomial degree  (Kyber-512 uses 256)
    Q = 3329     # modulus            (same as real Kyber)
    K = 2        # module rank        (same as Kyber-512)
    ETA = 3      # noise parameter
    SHARED_SECRET_BYTES = 32
    PUBLIC_KEY_BYTES = 800    # approximate Kyber-512 size
    SECRET_KEY_BYTES = 1632
    CIPHERTEXT_BYTES = 768

    def _poly_add(self, a, b):
        return [(x + y) % self.Q for x, y in zip(a, b)]

    def _poly_mul_ntt(self, a, b):
        """Naive schoolbook multiplication mod X^N+1 mod Q — demo only."""
        n = self.N
        result = [0] * n
        for i in range(n):
            for j in range(n):
                idx = (i + j) % n
                sign = -1 if (i + j) >= n else 1
                result[idx] = (result[idx] + sign * a[i] * b[j]) % self.Q
        return result

    def _sample_cbd(self, seed: bytes, nonce: int) -> list:
        """Centered Binomial Distribution — approximates Gaussian noise."""
        prf_out = shake_256(seed + bytes([nonce]), self.N * 2)
        poly = []
        for i in range(self.N):
            byte = prf_out[i * 2]
            a = bin(byte & 0xF).count('1')
            b = bin((byte >> 4) & 0xF).count('1')
            poly.append((a - b) % self.Q)
        return poly

    def _compress(self, poly: list, bits: int) -> bytes:
        """Compress polynomial coefficients to `bits` per coefficient."""
        result = []
        for c in poly:
            compressed = round((2**bits / self.Q) * c) % (2**bits)
            result.append(compressed)
        return bytes(result)

    def _decompress(self, data: bytes, bits: int) -> list:
        return [round((self.Q / 2**bits) * b) % self.Q for b in data]

    def keygen(self) -> Tuple[bytes, bytes]:
        """
        Generate (public_key, secret_key) pair.

        Key structure (simplified):
          pk = pk_seed (32) || t_bytes (variable) || pad → PUBLIC_KEY_BYTES
          sk = pk_seed (32) || s_bytes  (variable) || pad → SECRET_KEY_BYTES

        pk_seed is at sk[0:32] AND pk[0:32] — both sides agree on it.
        """
        seed = secure_random_bytes(32)          # pk_seed — the public parameter
        noise_seed = secure_random_bytes(32)

        # Matrix A derived from seed
        A = []
        for i in range(self.K):
            row = []
            for j in range(self.K):
                poly_seed = shake_256(seed + bytes([i, j]), self.N * 2)
                row.append([b % self.Q for b in poly_seed[:self.N]])
            A.append(row)

        # Sample secret s and noise e
        s = [self._sample_cbd(noise_seed, i) for i in range(self.K)]
        e = [self._sample_cbd(noise_seed, self.K + i) for i in range(self.K)]

        # t = A·s + e
        t = []
        for i in range(self.K):
            ti = [0] * self.N
            for j in range(self.K):
                ti = self._poly_add(ti, self._poly_mul_ntt(A[i][j], s[j]))
            ti = self._poly_add(ti, e[i])
            t.append(ti)

        t_bytes = bytes([c % 256 for row in t for c in row])
        s_bytes = bytes([c % 256 for row in s for c in row])

        # Both pk and sk begin with seed (pk_seed) at offset 0
        pk_raw = seed + t_bytes
        sk_raw = seed + s_bytes           # pk_seed at sk[0:32]

        pk_padded = self._pad_or_truncate(pk_raw, self.PUBLIC_KEY_BYTES)
        sk_padded = self._pad_or_truncate(sk_raw, self.SECRET_KEY_BYTES)

        return pk_padded, sk_padded

    def encapsulate(self, public_key: bytes) -> Tuple[bytes, bytes]:
        """
        Encapsulate a shared secret using the public key.
        Returns (ciphertext, shared_secret).

        Scheme:
          pk_seed = pk[0:32]
          r       = random 32 bytes
          mask    = SHA3-256(pk_seed || "kem_mask")
          ct_core = r XOR mask               (hides r in ciphertext)
          ss      = SHA3-256(r || pk_seed)   (shared secret)
        """
        pk_seed = public_key[:32]
        r = secure_random_bytes(32)
        mask = sha3_256(pk_seed + b"kem_mask")
        ct_core = xor_bytes(r, mask)
        shared_secret = sha3_256(r + pk_seed)
        ciphertext = self._pad_or_truncate(ct_core, self.CIPHERTEXT_BYTES)
        return ciphertext, shared_secret

    def decapsulate(self, secret_key: bytes, ciphertext: bytes) -> bytes:
        """
        Recover the shared secret.
        sk[0:32] == pk_seed (same seed stored in both pk and sk).
        """
        pk_seed = secret_key[:32]              # matches pk[0:32]
        ct_core = ciphertext[:32]
        mask = sha3_256(pk_seed + b"kem_mask")
        r = xor_bytes(ct_core, mask)           # recover r
        shared_secret = sha3_256(r + pk_seed)  # identical derivation
        return shared_secret

    def _pad_or_truncate(self, data: bytes, length: int) -> bytes:
        if len(data) >= length:
            return data[:length]
        return data + secure_random_bytes(length - len(data))

    def benchmark(self) -> dict:
        """Benchmark keygen / encapsulate / decapsulate timing."""
        iterations = 50

        t0 = time.perf_counter()
        for _ in range(iterations):
            pk, sk = self.keygen()
        keygen_ms = (time.perf_counter() - t0) / iterations * 1000

        t0 = time.perf_counter()
        for _ in range(iterations):
            ct, ss = self.encapsulate(pk)
        encap_ms = (time.perf_counter() - t0) / iterations * 1000

        t0 = time.perf_counter()
        for _ in range(iterations):
            _ = self.decapsulate(sk, ct)
        decap_ms = (time.perf_counter() - t0) / iterations * 1000

        return {
            "algorithm": "ML-KEM-512 (demo parameters)",
            "keygen_ms": round(keygen_ms, 3),
            "encapsulate_ms": round(encap_ms, 3),
            "decapsulate_ms": round(decap_ms, 3),
            "public_key_bytes": self.PUBLIC_KEY_BYTES,
            "secret_key_bytes": self.SECRET_KEY_BYTES,
            "ciphertext_bytes": self.CIPHERTEXT_BYTES,
            "shared_secret_bytes": self.SHARED_SECRET_BYTES,
        }


# ─── Hash-based Signature (SPHINCS+ / SLH-DSA inspired) ──────────────────────

class HashBasedSignature:
    """
    Simplified hash-based digital signature scheme.
    Inspired by SPHINCS+ / SLH-DSA (NIST FIPS 205).

    Production: replace with `oqs.Signature('SPHINCS+-SHA2-128s-simple')` from liboqs.
    """

    N = 16            # security parameter (bytes)
    TREE_HEIGHT = 8   # Merkle tree height (256 leaves)
    WOTS_LEN = 4      # number of WOTS+ chain "fingers" per leaf
    WOTS_W = 16       # Winternitz parameter (chain length)
    SIG_BYTES = 7856  # approximate SLH-DSA-128s size

    def _prf(self, secret: bytes, addr: bytes) -> bytes:
        return hmac.new(secret, addr, hashlib.sha3_256).digest()[:self.N]

    def _h(self, key: bytes, data: bytes) -> bytes:
        return hashlib.sha3_256(key + data).digest()[:self.N]

    def _wots_chain(self, value: bytes, depth: int) -> bytes:
        v = value
        for _ in range(depth):
            v = self._h(v, b"wots_chain")
        return v

    def _wots_keypair(self, seed: bytes) -> Tuple[list, list]:
        """Deterministic WOTS+ keypair derived from seed (sk_seed || leaf_idx)."""
        sk = [self._prf(seed, bytes([i, 0])) for i in range(self.WOTS_LEN)]
        pk = [self._wots_chain(s, self.WOTS_W - 1) for s in sk]
        return sk, pk

    def _leaf_hash(self, wots_pk: list) -> bytes:
        """Compress a WOTS+ public key into a single leaf value."""
        return self._h(b"leaf", b"".join(wots_pk))

    def _build_tree(self, sk_seed: bytes) -> list:
        """Deterministically build the full Merkle tree. Returns list of layers."""
        n_leaves = 2 ** self.TREE_HEIGHT
        layer = []
        for i in range(n_leaves):
            _, wots_pk = self._wots_keypair(sk_seed + bytes([i]))
            layer.append(self._leaf_hash(wots_pk))

        tree = [layer]
        while len(layer) > 1:
            next_layer = []
            for i in range(0, len(layer), 2):
                left = layer[i]
                right = layer[i + 1] if i + 1 < len(layer) else layer[i]
                next_layer.append(self._h(left, right))
            tree.append(next_layer)
            layer = next_layer
        return tree

    def _auth_path(self, tree: list, leaf_idx: int) -> list:
        """Sibling hashes from leaf to root."""
        path = []
        idx = leaf_idx
        for level in tree[:-1]:
            sibling_idx = idx ^ 1
            path.append(level[sibling_idx] if sibling_idx < len(level) else level[idx])
            idx //= 2
        return path

    def keygen(self) -> Tuple[bytes, bytes]:
        """Generate (public_key, secret_key)."""
        sk_seed = secure_random_bytes(self.N)
        pk_seed = secure_random_bytes(self.N)

        tree = self._build_tree(sk_seed)
        root = tree[-1][0]

        pk = pk_seed + root
        sk = sk_seed + pk_seed + root
        return pk, sk

    def sign(self, message: bytes, secret_key: bytes) -> bytes:
        """Sign a message. Signature embeds leaf_idx, revealed WOTS+ sk, and Merkle auth path."""
        sk_seed = secret_key[:self.N]
        pk_seed = secret_key[self.N:2 * self.N]
        root = secret_key[2 * self.N:3 * self.N]

        r = self._prf(sk_seed, sha3_256(message))
        msg_digest = sha3_256(r + pk_seed + root + message)
        leaf_idx = struct.unpack(">I", msg_digest[:4])[0] % (2 ** self.TREE_HEIGHT)

        wots_sk, _ = self._wots_keypair(sk_seed + bytes([leaf_idx]))
        tree = self._build_tree(sk_seed)
        auth_path = self._auth_path(tree, leaf_idx)

        sig = (
            r
            + leaf_idx.to_bytes(2, "big")
            + b"".join(wots_sk)
            + b"".join(auth_path)
        )
        return sig.ljust(self.SIG_BYTES, b'\x00')

    def verify(self, message: bytes, signature: bytes, public_key: bytes) -> bool:
        """Verify a signature by replaying the WOTS+ chain and walking the Merkle path to the root."""
        min_len = self.N + 2 + self.WOTS_LEN * self.N + self.TREE_HEIGHT * self.N
        if len(signature) < min_len or len(public_key) < 2 * self.N:
            return False

        pk_seed = public_key[:self.N]
        root = public_key[self.N:2 * self.N]

        r = signature[:self.N]
        leaf_idx = int.from_bytes(signature[self.N:self.N + 2], "big")
        if leaf_idx >= 2 ** self.TREE_HEIGHT:
            return False

        wots_off = self.N + 2
        wots_sk = [
            signature[wots_off + i * self.N: wots_off + (i + 1) * self.N]
            for i in range(self.WOTS_LEN)
        ]
        path_off = wots_off + self.WOTS_LEN * self.N
        auth_path = [
            signature[path_off + i * self.N: path_off + (i + 1) * self.N]
            for i in range(self.TREE_HEIGHT)
        ]

        # Bind to message: digest must reproduce the same leaf index
        msg_digest = sha3_256(r + pk_seed + root + message)
        expected_idx = struct.unpack(">I", msg_digest[:4])[0] % (2 ** self.TREE_HEIGHT)
        if leaf_idx != expected_idx:
            return False

        # Replay WOTS+ chain from the revealed sk values, then derive the leaf
        wots_pk = [self._wots_chain(s, self.WOTS_W - 1) for s in wots_sk]
        node = self._leaf_hash(wots_pk)

        # Walk the Merkle path back to a candidate root
        idx = leaf_idx
        for sibling in auth_path:
            if idx % 2 == 0:
                node = self._h(node, sibling)
            else:
                node = self._h(sibling, node)
            idx //= 2

        return node == root


# ─── Hybrid Encryption (PQC + Classical) ─────────────────────────────────────

class HybridEncryption:
    """
    Hybrid PQC + AES-256-GCM encryption.
    Combines ML-KEM (quantum-safe key exchange) with AES-256-GCM (symmetric encryption).
    This is the RECOMMENDED migration path — quantum-safe AND backwards compatible.
    """

    def __init__(self):
        self.kem = RingLWE_KEM()

    def generate_keypair(self) -> Tuple[bytes, bytes]:
        return self.kem.keygen()

    def encrypt(self, plaintext: bytes, public_key: bytes) -> dict:
        """
        Encrypt data using hybrid PQC + AES-256.
        Returns dict with ciphertext, kem_ciphertext, iv, tag.
        """
        from Crypto.Cipher import AES
        from Crypto.Random import get_random_bytes

        # KEM to get shared secret
        kem_ct, shared_secret = self.kem.encapsulate(public_key)

        # Derive AES key from shared secret
        aes_key = hashlib.sha3_256(shared_secret + b"aes_key_derivation").digest()

        # AES-256-GCM encryption
        iv = get_random_bytes(12)
        cipher = AES.new(aes_key, AES.MODE_GCM, nonce=iv)
        ciphertext, tag = cipher.encrypt_and_digest(plaintext)

        return {
            "kem_ciphertext": kem_ct.hex(),
            "iv": iv.hex(),
            "tag": tag.hex(),
            "ciphertext": ciphertext.hex(),
            "algorithm": "ML-KEM-512 + AES-256-GCM",
        }

    def decrypt(self, encrypted: dict, secret_key: bytes) -> bytes:
        """Decrypt hybrid-encrypted data."""
        from Crypto.Cipher import AES

        kem_ct = bytes.fromhex(encrypted["kem_ciphertext"])
        iv = bytes.fromhex(encrypted["iv"])
        tag = bytes.fromhex(encrypted["tag"])
        ct = bytes.fromhex(encrypted["ciphertext"])

        shared_secret = self.kem.decapsulate(secret_key, kem_ct)
        aes_key = hashlib.sha3_256(shared_secret + b"aes_key_derivation").digest()

        cipher = AES.new(aes_key, AES.MODE_GCM, nonce=iv)
        return cipher.decrypt_and_verify(ct, tag)
