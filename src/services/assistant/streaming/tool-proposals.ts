import type { AssistantContext } from "../schemas";

export type TransferProposal = {
  to?: string;
  amountSol?: number;
  address?: string;
  estimatedFeeSol?: number;
  network?: string;
};

const DEFAULT_ESTIMATED_FEE_SOL = 0.008;
const WALLET_AUTH_REQUIRED_PREFIX = "Wallet authorization required";

export function isWalletAuthRequiredOutput(output: unknown): boolean {
  return (
    typeof output === "string" &&
    output.startsWith(WALLET_AUTH_REQUIRED_PREFIX)
  );
}

export function emitWalletAuthRequest(
  enqueue: (event: Record<string, unknown>) => void,
  toolId: string,
  toolName: string,
  context: AssistantContext,
): void {
  const messageId = crypto.randomUUID();

  enqueue({ type: "message-start", messageId, role: "assistant" });
  enqueue({
    type: "part-start",
    messageId,
    part: {
      type: "component",
      id: `wallet-auth-${toolId}`,
      component: "wallet-auth",
      props: {
        tool: toolName,
        network: context.network ?? "devnet",
      },
    },
  });
  enqueue({ type: "message-end", messageId, finishReason: "end_turn" });
}

export function emitTransferProposal(
  enqueue: (event: Record<string, unknown>) => void,
  toolId: string,
  proposal: TransferProposal,
  context: AssistantContext,
): void {
  if (typeof proposal.to !== "string" || typeof proposal.amountSol !== "number") {
    return;
  }

  const messageId = crypto.randomUUID();

  enqueue({ type: "message-start", messageId, role: "assistant" });
  enqueue({
    type: "part-start",
    messageId,
    part: {
      type: "component",
      id: `transfer-proposal-${toolId}`,
      component: "transfer-proposal",
      props: {
        to: proposal.to,
        amountSol: proposal.amountSol,
        estimatedFeeSol:
          typeof proposal.estimatedFeeSol === "number"
            ? proposal.estimatedFeeSol
            : DEFAULT_ESTIMATED_FEE_SOL,
        network:
          typeof proposal.network === "string"
            ? proposal.network
            : (context.network ?? "devnet"),
      },
    },
  });
  enqueue({
    type: "part-start",
    messageId,
    part: {
      type: "buttons",
      id: `transfer-confirm-${toolId}`,
      buttons: [
        {
          id: "confirm-transfer",
          label: "Confirmar transferência",
          action: "confirm_transfer",
          payload: { to: proposal.to, amountSol: proposal.amountSol },
        },
      ],
    },
  });
  enqueue({ type: "message-end", messageId, finishReason: "end_turn" });
}

export function emitFaucetProposal(
  enqueue: (event: Record<string, unknown>) => void,
  toolId: string,
  address: string,
): void {
  const messageId = crypto.randomUUID();

  enqueue({ type: "message-start", messageId, role: "assistant" });
  enqueue({
    type: "part-start",
    messageId,
    part: {
      type: "buttons",
      id: `faucet-confirm-${toolId}`,
      buttons: [
        {
          id: "request-faucet",
          label: "Solicitar airdrop",
          action: "request_faucet",
          payload: { address },
        },
      ],
    },
  });
  enqueue({ type: "message-end", messageId, finishReason: "end_turn" });
}
