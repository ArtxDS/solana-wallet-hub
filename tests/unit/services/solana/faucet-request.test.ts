import { describe, expect, it } from "vitest";
import {
  INVALID_FAUCET_ADDRESS_MESSAGE,
  parseFaucetRecipient,
  parseFaucetRequestBody,
} from "@/services/solana/faucet-request";

const VALID_ADDRESS = "11111111111111111111111111111111";

describe("faucet request parsing", () => {
  it("accepts a valid address", () => {
    expect(parseFaucetRecipient(VALID_ADDRESS)?.toBase58()).toBe(VALID_ADDRESS);
    expect(parseFaucetRecipient(` ${VALID_ADDRESS} `)?.toBase58()).toBe(
      VALID_ADDRESS,
    );
  });

  it("rejects invalid payloads", () => {
    expect(parseFaucetRecipient(undefined)).toBeNull();
    expect(parseFaucetRecipient("")).toBeNull();
    expect(parseFaucetRecipient("   ")).toBeNull();
    expect(parseFaucetRecipient("not-an-address")).toBeNull();
    expect(parseFaucetRecipient(42)).toBeNull();
  });

  it("extracts the address from the request body", () => {
    expect(parseFaucetRequestBody({ address: VALID_ADDRESS })?.toBase58()).toBe(
      VALID_ADDRESS,
    );
    expect(parseFaucetRequestBody({})).toBeNull();
    expect(parseFaucetRequestBody(null)).toBeNull();
    expect(parseFaucetRequestBody("string")).toBeNull();
  });

  it("exposes the shared invalid address message", () => {
    expect(INVALID_FAUCET_ADDRESS_MESSAGE).toBe(
      "Informe um endereço Solana válido.",
    );
  });
});
