import { WalletAdapterNetwork } from "@solana/wallet-adapter-base";

export type SolanaNetwork =
  | WalletAdapterNetwork.Devnet
  | WalletAdapterNetwork.Mainnet;

export const DEFAULT_SOLANA_NETWORK: SolanaNetwork =
  process.env.NEXT_PUBLIC_NETWORK === WalletAdapterNetwork.Mainnet
    ? WalletAdapterNetwork.Mainnet
    : WalletAdapterNetwork.Devnet;

export const NETWORK_STORAGE_KEY = "solana-wallet-hub:network";

export const NETWORK_LABELS: Record<SolanaNetwork, string> = {
  [WalletAdapterNetwork.Devnet]: "Devnet",
  [WalletAdapterNetwork.Mainnet]: "Mainnet",
};

export function isSolanaNetwork(value: string | null): value is SolanaNetwork {
  return (
    value === WalletAdapterNetwork.Devnet ||
    value === WalletAdapterNetwork.Mainnet
  );
}

export function resolveSolanaNetwork(network: string): SolanaNetwork {
  return network === WalletAdapterNetwork.Mainnet
    ? WalletAdapterNetwork.Mainnet
    : WalletAdapterNetwork.Devnet;
}

// The browser talks to our own route, so the provider key stays on the server.
// Wallet adapters infer the cluster from this URL: the path names Devnet, and
// Mainnet needs its public endpoint spelled out or localhost reads as Localnet.
export function getRpcProxyUrl(network: SolanaNetwork): string {
  const origin =
    typeof window === "undefined" ? "http://localhost" : window.location.origin;
  const clusterHint =
    network === WalletAdapterNetwork.Mainnet
      ? "?cluster=https://api.mainnet-beta.solana.com"
      : "";

  return `${origin}/api/rpc/${network}${clusterHint}`;
}

export function getExplorerUrl(
  type: "address" | "tx",
  value: string,
  network: SolanaNetwork,
) {
  const clusterQuery =
    network === WalletAdapterNetwork.Mainnet ? "" : `?cluster=${network}`;

  return `https://explorer.solana.com/${type}/${value}${clusterQuery}`;
}
