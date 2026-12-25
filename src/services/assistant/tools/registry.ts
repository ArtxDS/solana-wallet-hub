import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import type { AssistantContext } from "../schemas";
import { getBalanceTool } from "./get-balance";
import { getTransactionsTool } from "./get-transactions";
import { explainTransactionTool } from "./explain-transaction";
import { networkStatusTool } from "./network-status";
import { requestFaucetTool } from "./request-faucet";
import { prepareTransferTool } from "./prepare-transfer";
import { toolInputSchemas } from "./schemas";
import type {
  AssistantToolRegistration,
  AssistantToolRuntime,
} from "./types";

export const ASSISTANT_TOOL_REGISTRATIONS: readonly AssistantToolRegistration[] = [
  {
    name: "get_balance",
    description: "Get the SOL balance of the authenticated wallet or an explicitly requested public Solana address. Read-only. Do not use for a transfer destination unless the user asks for a balance.",
    inputSchema: toolInputSchemas.get_balance,
    handler: (raw, context, runtime) => getBalanceTool(raw, context, runtime),
  },
  {
    name: "get_recent_transactions",
    description: "Get recent transactions for the authenticated wallet or an explicitly requested public Solana address. Read-only. Do not use during an active transfer unless the user asks for history.",
    inputSchema: toolInputSchemas.get_recent_transactions,
    handler: (raw, context, runtime) => getTransactionsTool(raw, context, runtime),
  },
  {
    name: "explain_transaction",
    description: "Parse and explain a Solana transaction in human-readable form. Read-only.",
    inputSchema: toolInputSchemas.explain_transaction,
    handler: (raw, context, runtime) => explainTransactionTool(raw, context, runtime),
  },
  {
    name: "get_network_status",
    description: "Get the current Solana network status and RPC latency.",
    inputSchema: toolInputSchemas.get_network_status,
    handler: (raw, context, runtime) => networkStatusTool(raw, context, runtime),
  },
  {
    name: "request_devnet_faucet",
    description: "Validate and prepare a Devnet faucet request for the authenticated wallet. Does NOT dispatch — returns a proposal for explicit user confirmation.",
    inputSchema: toolInputSchemas.request_devnet_faucet,
    handler: (raw, context, runtime) => requestFaucetTool(raw, context, runtime),
  },
  {
    name: "prepare_transfer",
    description: "Validate and prepare a SOL transfer proposal from the authenticated wallet. Does NOT send — returns a proposal for user confirmation.",
    inputSchema: toolInputSchemas.prepare_transfer,
    handler: (raw, context, runtime) => prepareTransferTool(raw, context, runtime),
  },
];

const registrationsByName = new Map(
  ASSISTANT_TOOL_REGISTRATIONS.map((registration) => [registration.name, registration]),
);

export const ASSISTANT_TOOLS: Anthropic.Tool[] = ASSISTANT_TOOL_REGISTRATIONS.map((registration) => ({
  name: registration.name,
  description: registration.description,
  input_schema: z.toJSONSchema(registration.inputSchema) as Anthropic.Tool["input_schema"],
}));

export async function executeRegisteredTool(
  name: string,
  input: unknown,
  context: AssistantContext,
  runtime: AssistantToolRuntime = {},
): Promise<unknown> {
  const registration = registrationsByName.get(name);
  if (!registration) throw new Error(`Unknown tool: ${name}`);
  return registration.handler(input, context, runtime);
}
