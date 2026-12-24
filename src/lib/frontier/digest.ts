// Content digests for records and release files. Self-contained so scripts/build-manifests.ts can load it.
import {createHash} from "node:crypto";

export function sha256(bytes: Uint8Array): Uint8Array {
  return new Uint8Array(createHash("sha256").update(bytes).digest());
}

export function toHex(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("hex");
}

/** RFC 6920 named-information URI for a SHA-256 digest: ni:///sha-256;<base64url, no padding>. */
export function niUri(digest: Uint8Array): string {
  return `ni:///sha-256;${Buffer.from(digest).toString("base64url")}`;
}

const BASE32 = "abcdefghijklmnopqrstuvwxyz234567";

/** RFC 4648 base32, lowercase, no padding: the multibase "b" alphabet. */
export function base32(bytes: Uint8Array): string {
  let bits = 0, value = 0, out = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += BASE32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += BASE32[(value << (5 - bits)) & 31];
  return out;
}

/**
 * CIDv1 with the raw codec (0x55) and a sha2-256 multihash, multibase base32.
 * For files under one IPFS block this equals `ipfs add --cid-version=1 --raw-leaves`.
 */
export function cidV1Raw(digest: Uint8Array): string {
  if (digest.length !== 32) throw new Error("cidV1Raw expects a 32-byte SHA-256 digest");
  return `b${base32(Uint8Array.from([0x01, 0x55, 0x12, 0x20, ...digest]))}`;
}

export interface FileDigest {
  bytes: number;
  sha256: string;
  ni_uri: string;
  cid: string;
}

export function digestFile(bytes: Uint8Array): FileDigest {
  const digest = sha256(bytes);
  return {bytes: bytes.length, sha256: toHex(digest), ni_uri: niUri(digest), cid: cidV1Raw(digest)};
}
