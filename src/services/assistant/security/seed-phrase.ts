const PRIVATE_KEY_PATTERNS = [
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/,
  /\b(?:0x)?[0-9a-f]{64,}\b/i,
  /\b[1-9A-HJ-NP-Za-km-z]{87,88}\b/,
  /\[\s*(?:\d{1,3}\s*,\s*){63,}\d{1,3}\s*\]/,
];

const MNEMONIC_LENGTHS = [12, 15, 18, 21, 24] as const;
const MNEMONIC_WORD = /^[a-z]{3,8}$/;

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
  return containsMnemonicLikeSequence(text);
}
