import type { AssistantActionEvent } from "@artxds/widget-kit/assistant";
import { shortenAddress } from "@/lib/solana/format";

export const SIGNATURE_REQUIRED_ACTIONS = [
  "confirm_transfer",
  "request_faucet",
  "airdrop",
] as const;

export const MISSING_SIGNATURE_ERROR = "Wallet authorization required";

export function actionRequiresSignature(action: string | undefined): boolean {
  return (
    !!action &&
    (SIGNATURE_REQUIRED_ACTIONS as readonly string[]).includes(action)
  );
}

function actionPayload(
  event: AssistantActionEvent | null,
): Record<string, unknown> {
  const payload = event?.payload;
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return {};
  }
  return payload as Record<string, unknown>;
}

export function describeSignatureReason(
  event: AssistantActionEvent | null,
  networkLabel: string,
): string {
  const action = event?.action ?? event?.button?.action;
  const payload = actionPayload(event);

  if (action === "confirm_transfer") {
    const amountSol = payload.amountSol;
    const to = typeof payload.to === "string" ? payload.to : null;
    const amount =
      typeof amountSol === "number" ? `${amountSol} SOL` : "a transferência";
    return to
      ? `para autorizar ${amount} para ${shortenAddress(to, 4, "…")} na rede ${networkLabel}.`
      : `para autorizar ${amount} na rede ${networkLabel}.`;
  }

  if (action === "request_faucet" || action === "airdrop") {
    return `para solicitar SOL de teste na rede ${networkLabel}.`;
  }

  return `para autorizar esta ação na rede ${networkLabel}.`;
}

export function isMissingSignatureToolResult(part: unknown): boolean {
  if (!part || typeof part !== "object") return false;

  const candidate = part as { type?: unknown; isError?: unknown; output?: unknown };
  if (candidate.type !== "tool-result") return false;
  if (candidate.isError !== true) return false;

  const output = candidate.output;
  if (typeof output !== "string") return false;

  return output.includes(MISSING_SIGNATURE_ERROR);
}
