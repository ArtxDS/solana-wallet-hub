import "server-only";
import { PublicKey } from "@solana/web3.js";
import type { WalletAsset } from "@/types/wallet-assets";
import { createServerConnection } from "./connection";

const TOKEN_PROGRAM_IDS = [
  "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
  "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
];

type TokenAccount = {
  mint?: string;
  tokenAmount?: { amount?: string; decimals?: number; uiAmount?: number };
};

export async function fetchRpcAssets(
  rpcUrl: string,
  owner: PublicKey,
): Promise<WalletAsset[]> {
  const connection = createServerConnection(rpcUrl, "confirmed");
  const programs = TOKEN_PROGRAM_IDS.map((programId) => new PublicKey(programId));

  const groups = await Promise.all(
    programs.map((programId) =>
      connection.getParsedTokenAccountsByOwner(
        owner,
        { programId },
        "confirmed",
      ),
    ),
  );

  const accounts = groups.flatMap(({ value }) =>
    value.flatMap(({ account }) => {
      const parsedAccount = account.data as {
        parsed?: { info?: TokenAccount };
      };
      const info = parsedAccount.parsed?.info;
      const amount = info?.tokenAmount?.uiAmount;
      if (!info?.mint || typeof amount !== "number" || amount <= 0) return [];

      return [
        {
          mint: info.mint,
          name: "Token Solana",
          symbol: "",
          image: null,
          amount,
          decimals: info.tokenAmount?.decimals ?? 0,
          priceUsd: null,
          valueUsd: null,
        },
      ];
    }),
  );

  const byMint = new Map<string, (typeof accounts)[number]>();
  for (const asset of accounts) {
    const existing = byMint.get(asset.mint);
    if (existing) existing.amount += asset.amount;
    else byMint.set(asset.mint, asset);
  }

  return [...byMint.values()];
}
