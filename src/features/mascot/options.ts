import type { MascotOptions } from "@artxds/widget-kit";
import type { MascotEvent } from "./events";
import { getReaction } from "./events";

const LOADING_RESOLVERS = new Set([
  "faucet:success",
  "faucet:error",
  "faucet:cooldown",
  "faucet:rate_limited",
  "transfer:confirmed",
  "transfer:failed",
]);

const EVENT_TYPES: MascotEvent["type"][] = [
  "wallet:connected",
  "wallet:disconnected",
  "faucet:request",
  "faucet:success",
  "faucet:cooldown",
  "faucet:rate_limited",
  "faucet:error",
  "transfer:invalid_address",
  "transfer:sending",
  "transfer:confirmed",
  "transfer:failed",
  "transfer:high_value",
  "balance:zero",
  "balance:increased",
  "balance:low_for_fee",
  "history:new_tx",
  "network:changed",
  "ui:poke",
  "ui:pet",
];

export const mascotEventMap: NonNullable<MascotOptions["eventMap"]> = Object.fromEntries(
  EVENT_TYPES.map((type) => {
    const reaction = getReaction({ type } as MascotEvent);
    return [
      type,
      {
        mood: reaction.mood,
        resolves: LOADING_RESOLVERS.has(type) ? ["loading"] : undefined,
      },
    ];
  })
);

export function mascotMessages(eventName: string, payload?: unknown): string | undefined {
  try {
    const event = {
      type: eventName,
      ...(payload && typeof payload === "object" ? (payload as Record<string, unknown>) : {}),
    } as MascotEvent;
    return getReaction(event).message;
  } catch {
    return undefined;
  }
}

export const mascotOptions: MascotOptions = {
  theme: "aurora",
  parts: {
    ears: "pods",
    topCap: "band",
    chest: "collar",
    accessory: "none",
    base: "platform",
    arms: "wings",
  },
  behavior: {
    followPointer: true,
    idleLook: true,
    autoBlink: { minMs: 2000, maxMs: 5800 },
    autoWave: { minMs: 9000, maxMs: 16000, onMount: true },
    sleepAfterMs: 60000,
    reducedMotion: "auto",
  },
  bubble: false,
  a11y: { label: "Mascote robozinho Solana", announce: false, decorative: false },
  messages: mascotMessages,
  eventMap: mascotEventMap,
};
