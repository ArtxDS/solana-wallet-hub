import type { WalletAuthPayload } from "@/lib/solana/wallet-auth";
import type { AssistantMode } from "./types";

export function buildAssistantContext(
  address: string | null | undefined,
  network: string,
  mode: AssistantMode,
  isMainnet: boolean,
  walletAuth?: WalletAuthPayload | null,
): Record<string, unknown> {
  return {
    address: address ?? null,
    network,
    mode,
    isMainnet,
    ...(mode === "send" ? { intent: "transfer" } : {}),
    ...(walletAuth ? { walletAuth } : {}),
  };
}
