import type { DetectedDropoverVariant } from "./types";

const BASE58_PATTERN = /^[1-9A-HJ-NP-Za-km-z]+$/;

export const KNOWN_PROGRAM_IDS: Record<string, string> = {
  "11111111111111111111111111111111": "System Program",
  TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA: "SPL Token Program",
  TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb: "Token-2022 Program",
  ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL:
    "Associated Token Account",
  metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s:
    "Metaplex Token Metadata",
  JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4: "Jupiter V6 Aggregator",
  "675kPX9MHTjS2zt1qfr1NYHuzeLXfQM9H24wFSUt1Mp8": "Raydium AMM",
  whirLbMiicVdio4qvUfM5KAg6Ct8VwpYzGff3uctyCc: "Orca Whirlpool",
};

const NFT_QUERY_PATTERN =
  /(?:^|\s)(?:nft|collection|coleção|metaplex)(?:\s|$)|\b[a-z0-9 ]+#\d+\b/i;

export function getKnownProgramName(address: string): string | null {
  return KNOWN_PROGRAM_IDS[address] ?? null;
}

export function detectDropoverVariant(query: string): DetectedDropoverVariant {
  const trimmed = query.trim();

  if (!trimmed) return "overview";

  if (!BASE58_PATTERN.test(trimmed)) {
    return NFT_QUERY_PATTERN.test(trimmed) ? "nft" : "not_found";
  }

  if (trimmed.length >= 86 && trimmed.length <= 90) {
    return "transaction";
  }

  if (trimmed.length >= 32 && trimmed.length <= 44) {
    return KNOWN_PROGRAM_IDS[trimmed] ? "program" : "wallet";
  }

  return "not_found";
}
