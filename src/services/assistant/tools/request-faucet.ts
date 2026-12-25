import { PublicKey } from "@solana/web3.js";
import { WalletAdapterNetwork } from "@solana/wallet-adapter-base";
import { getFaucetAmountSol } from "@/services/solana/faucet-config";
import type { AssistantContext } from "../schemas";
import { toolInputSchemas } from "./schemas";
import { resolveToolNetwork } from "./tool-runtime";
import { throwIfAborted } from "@/utils/timeout";
import type { AssistantToolRuntime } from "./types";

export async function requestFaucetTool(
  raw: unknown,
  context: AssistantContext,
  runtime: AssistantToolRuntime = {},
) {
  if (resolveToolNetwork(context) === WalletAdapterNetwork.Mainnet) {
    throw new Error("Faucet not available on Mainnet. Only works on Devnet.");
  }

  const input = toolInputSchemas.request_devnet_faucet.parse(raw);
  if (input.address) new PublicKey(input.address);

  const authorizedAddress = context.authenticatedAddress;
  if (!authorizedAddress) {
    throw new Error("Wallet authorization required. Sign the authorization message in the panel.");
  }
  if (input.address && input.address !== authorizedAddress) {
    throw new Error("Faucet requests are limited to the authorized wallet.");
  }

  throwIfAborted(runtime.signal);

  const amountSol = getFaucetAmountSol();
  if (!amountSol) {
    throw new Error("Faucet is not available right now.");
  }

  return {
    proposal: true,
    address: authorizedAddress,
    amountSol,
    network: "devnet",
  };
}
