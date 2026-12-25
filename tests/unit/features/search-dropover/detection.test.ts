import { describe, expect, it } from "vitest";
import {
  detectDropoverVariant,
  getKnownProgramName,
  KNOWN_PROGRAM_IDS,
} from "@/features/search-dropover/detection";

const TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
const MINT = "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263";
const SIGNATURE =
  "5wHu1qwD4kLPqBqZ8mM3QjJnG2QFxvLqRTvHkPBKSG1wCEH2vGfdxYx9JmRRb2xKq9vYcTpL7wNs3HdQm5ZfXaE8j";

describe("detectDropoverVariant", () => {
  it("classifies a transaction signature by its length", () => {
    expect(detectDropoverVariant(SIGNATURE)).toBe("transaction");
  });

  it("classifies a known program address as a program", () => {
    expect(detectDropoverVariant(TOKEN_PROGRAM)).toBe("program");
    expect(detectDropoverVariant("11111111111111111111111111111111")).toBe(
      "program",
    );
  });

  it("classifies an unknown address as a wallet", () => {
    expect(detectDropoverVariant(MINT)).toBe("wallet");
  });

  it("classifies an empty query as the overview", () => {
    expect(detectDropoverVariant("")).toBe("overview");
    expect(detectDropoverVariant("   ")).toBe("overview");
  });

  it("classifies an nft name as the nft variant", () => {
    expect(detectDropoverVariant("Mad Lads #4812")).toBe("nft");
    expect(detectDropoverVariant("minha coleção favorita")).toBe("nft");
  });

  it("classifies an invalid query as not found", () => {
    expect(detectDropoverVariant("qual é o saldo da carteira")).toBe(
      "not_found",
    );
    expect(detectDropoverVariant("0OIl")).toBe("not_found");
  });
});

describe("getKnownProgramName", () => {
  it("resolves the known program names", () => {
    expect(getKnownProgramName(TOKEN_PROGRAM)).toBe("SPL Token Program");
    expect(getKnownProgramName(MINT)).toBeNull();
  });

  it("keeps every known program id valid", () => {
    for (const programId of Object.keys(KNOWN_PROGRAM_IDS)) {
      expect(detectDropoverVariant(programId)).toBe("program");
    }
  });
});
