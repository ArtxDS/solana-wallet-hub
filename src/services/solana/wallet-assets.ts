import "server-only";
import { PublicKey } from "@solana/web3.js";
import { z } from "zod";
import { getSolanaRpcUrlByName as getRpcUrl } from "@/lib/solana/config";
import { ServiceError } from "@/services/errors";
import { fetchDasAssets } from "./wallet-assets-das";
import type { WalletAsset } from "@/types/wallet-assets";
import { fetchRpcAssets } from "./wallet-assets-rpc";

export type { WalletAsset } from "@/types/wallet-assets";

const requestSchema = z.object({
  address: z.string().min(1),
  network: z.enum(["mainnet-beta", "devnet"]),
});

export class WalletAssetsQueryError extends ServiceError {
  constructor(
    message: string,
    readonly status: 400 | 502,
  ) {
    super(message, status);
    this.name = "WalletAssetsQueryError";
  }
}

export async function listWalletAssets(input: {
  address: string | null;
  network: string | null;
}): Promise<{ assets: WalletAsset[]; source: "das" | "rpc" }> {
  const parsed = requestSchema.safeParse(input);
  if (!parsed.success) {
    throw new WalletAssetsQueryError("Invalid wallet or network.", 400);
  }

  let owner: PublicKey;
  try {
    owner = new PublicKey(parsed.data.address);
  } catch {
    throw new WalletAssetsQueryError("Invalid wallet address.", 400);
  }

  const rpcUrl = getRpcUrl(parsed.data.network);

  const dasAssets = await fetchDasAssets(rpcUrl, owner);
  if (dasAssets) return { assets: dasAssets, source: "das" };

  try {
    return { assets: await fetchRpcAssets(rpcUrl, owner), source: "rpc" };
  } catch {
    throw new WalletAssetsQueryError(
      "Não foi possível carregar os tokens desta carteira.",
      502,
    );
  }
}
