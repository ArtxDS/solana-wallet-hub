import { ed25519 } from "@noble/curves/ed25519";
import bs58 from "bs58";

const PRIVATE_KEY_PATTERNS = [
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/,
  /\b(?:0x)?[0-9a-f]{64,}\b/i,
  /\[\s*(?:\d{1,3}\s*,\s*){63,}\d{1,3}\s*\]/,
];

const BASE58_64_BYTES = /\b[1-9A-HJ-NP-Za-km-z]{64,88}\b/g;

const MNEMONIC_LENGTHS = [12, 15, 18, 21, 24] as const;
const MNEMONIC_WORD = /^[a-z]{3,8}$/;

// Transaction signatures and secret keys are both 64 bytes in base58. Only a
// secret key carries its own public key in the last 32 bytes.
function isSolanaSecretKey(candidate: string): boolean {
  const bytes = bs58.decode(candidate);
  if (bytes.length !== 64) return false;

  const publicKey = ed25519.getPublicKey(bytes.subarray(0, 32));
  return publicKey.every((byte, index) => byte === bytes[32 + index]);
}

function containsSolanaSecretKey(text: string): boolean {
  return (text.match(BASE58_64_BYTES) ?? []).some(isSolanaSecretKey);
}

function normalizeMnemonicWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function containsMnemonicLikeSequence(text: string): boolean {
  const words = normalizeMnemonicWords(text);
  if (words.length < 12) return false;

  for (const length of MNEMONIC_LENGTHS) {
    for (let start = 0; start + length <= words.length; start += 1) {
      let matches = true;

      for (let index = start; index < start + length; index += 1) {
        if (!MNEMONIC_WORD.test(words[index])) {
          matches = false;
          break;
        }
      }

      if (matches) return true;
    }
  }

  return false;
}

export function containsSeedPhrase(text: string): boolean {
  if (PRIVATE_KEY_PATTERNS.some((pattern) => pattern.test(text))) return true;
  if (containsSolanaSecretKey(text)) return true;
  return containsMnemonicLikeSequence(text);
}
