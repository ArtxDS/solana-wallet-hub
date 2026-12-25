import "server-only";
import { WalletAdapterNetwork } from "@solana/wallet-adapter-base";
import { resolveSolanaNetwork, type SolanaNetwork } from "@/lib/solana/config";

// The NEXT_PUBLIC_ names are the previous ones, still read so existing
// environments keep working. Never read them from client code: Next.js would
// inline the provider key into the browser bundle.
export function getConfiguredRpcUrl(network: SolanaNetwork): string | undefined {
  return network === WalletAdapterNetwork.Mainnet
    ? process.env.SOLANA_RPC_URL || process.env.NEXT_PUBLIC_RPC_URL
    : process.env.SOLANA_DEVNET_RPC_URL || process.env.NEXT_PUBLIC_DEVNET_RPC_URL;
}

export function getSolanaRpcUrl(networkName: string): string {
  const network = resolveSolanaNetwork(networkName);

  return (
    getConfiguredRpcUrl(network) ||
    (network === WalletAdapterNetwork.Mainnet
      ? "https://api.mainnet-beta.solana.com"
      : "https://api.devnet.solana.com")
  );
}
