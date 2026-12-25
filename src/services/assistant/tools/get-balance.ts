import { PublicKey } from "@solana/web3.js";
import { getBalanceSol } from "@/services/solana/balance";
import type { AssistantContext } from "../schemas";
import { toolInputSchemas } from "./schemas";
import { resolveToolNetwork, getToolRpcUrl, withToolTimeout } from "./tool-runtime";
import type { AssistantToolRuntime } from "./types";

export async function getBalanceTool(
  raw: unknown,
  context: AssistantContext,
  runtime: AssistantToolRuntime = {},
) {
  const requestedAddress = toolInputSchemas.get_balance.parse(raw).address?.trim();
  const address = requestedAddress || context.address;
  if (!address) throw new Error("No wallet address available.");
  new PublicKey(address);

  const network = resolveToolNetwork(context);
  const balanceSol = await withToolTimeout(runtime, () =>
    getBalanceSol(getToolRpcUrl(context), address, runtime.signal),
  );

  return { address, balanceSol, network };
}
