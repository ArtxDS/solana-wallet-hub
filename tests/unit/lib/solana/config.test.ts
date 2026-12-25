import { describe, expect, it } from "vitest";
import { WalletAdapterNetwork } from "@solana/wallet-adapter-base";
import { getRpcProxyUrl } from "@/lib/solana/config";

describe("getRpcProxyUrl", () => {
  it("lets wallet adapters recognize the cluster", () => {
    const devnet = getRpcProxyUrl(WalletAdapterNetwork.Devnet);
    const mainnet = getRpcProxyUrl(WalletAdapterNetwork.Mainnet);

    expect(new URL(devnet).pathname).toBe("/api/rpc/devnet");
    expect(devnet).not.toContain("mainnet");
    expect(new URL(mainnet).pathname).toBe("/api/rpc/mainnet-beta");
    expect(mainnet).toContain("https://api.mainnet-beta.solana.com");
  });
});
