import "server-only";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { WalletAdapterNetwork } from "@solana/wallet-adapter-base";
import { getConfiguredRpcUrl } from "@/lib/solana/config";
import { getRedisCredentials } from "@/services/redis";

export const FAUCET_DEFAULT_AMOUNT_SOL = 0.08;

export type FaucetConfig = {
  rpcUrl: string;
  secretKey: string;
  redisUrl: string;
  redisToken: string;
  amountSol: number;
};

export function getFaucetAmountSol(): number | null {
  const amountSol = Number(
    process.env.FAUCET_AMOUNT_SOL ?? String(FAUCET_DEFAULT_AMOUNT_SOL),
  );

  return Number.isFinite(amountSol) && amountSol > 0 ? amountSol : null;
}

export function getFaucetConfig(): FaucetConfig {
  const rpcUrl = getConfiguredRpcUrl(WalletAdapterNetwork.Devnet);
  const secretKey = process.env.FAUCET_SECRET_KEY;
  const redis = getRedisCredentials();
  const amountSol = getFaucetAmountSol();

  if (
    !rpcUrl ||
    !secretKey ||
    !redis ||
    !amountSol ||
    Math.round(amountSol * LAMPORTS_PER_SOL) <= 0
  ) {
    throw new Error("Faucet configuration is incomplete.");
  }

  return {
    rpcUrl,
    secretKey,
    redisUrl: redis.url,
    redisToken: redis.token,
    amountSol,
  };
}
