import type { CardId } from "./types";

export function assistantSessionKey(
  activeCardId: CardId,
  address: string | null | undefined,
): string {
  return `${activeCardId}:${address ?? "disconnected"}`;
}
