import { ed25519 } from "@noble/curves/ed25519";
import { Keypair } from "@solana/web3.js";
import bs58 from "bs58";
import {
  buildWalletAuthMessage,
  createWalletAuthNonce,
  type WalletAuthPayload,
} from "@/lib/solana/wallet-auth";
import type { AssistantMessage } from "@/services/assistant/schemas";

export type SignedWalletAuth = {
  address: string;
  message: string;
  signature: string;
  issuedAt: number;
  nonce: string;
  payload: WalletAuthPayload;
};

export function createSignedWalletAuth(
  options: {
    network?: WalletAuthPayload["network"];
    issuedAt?: number;
    keypair?: Keypair;
  } = {},
): SignedWalletAuth {
  const keypair = options.keypair ?? Keypair.generate();
  const address = keypair.publicKey.toBase58();
  const network = options.network ?? "devnet";
  const issuedAt = options.issuedAt ?? Date.now();
  const nonce = createWalletAuthNonce();
  const message = buildWalletAuthMessage(address, network, issuedAt, nonce);
  const signature = bs58.encode(
    ed25519.sign(
      new TextEncoder().encode(message),
      keypair.secretKey.slice(0, 32),
    ),
  );

  return {
    address,
    message,
    signature,
    issuedAt,
    nonce,
    payload: { address, network, message, signature, issuedAt, nonce },
  };
}

export function textMessage(
  id: string,
  role: AssistantMessage["role"],
  text: string,
): AssistantMessage {
  return {
    id,
    role,
    parts: [{ type: "text", id: `${id}-p`, text }],
    status: "complete",
  } as AssistantMessage;
}

export function toolCallMessage(
  id: string,
  toolCallId: string,
  name: string,
  input?: unknown,
): AssistantMessage {
  return {
    id,
    role: "assistant",
    parts: [{ type: "tool-call", id: `${id}-tc`, toolCallId, name, input }],
    status: "complete",
  } as AssistantMessage;
}

export function toolResultMessage(
  id: string,
  toolCallId: string,
  output: unknown,
  status: "completed" | "failed" = "completed",
): AssistantMessage {
  return {
    id,
    role: "assistant",
    parts: [{ type: "tool-result", id: `${id}-tr`, toolCallId, output, status }],
    status: "complete",
  } as AssistantMessage;
}
