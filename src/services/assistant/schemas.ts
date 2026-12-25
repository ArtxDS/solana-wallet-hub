import { z } from "zod";
import { WalletAuthPayloadSchema } from "@/lib/solana/wallet-auth-schema";
import { MAX_MESSAGE_LENGTH, MAX_REQUEST_MESSAGES } from "./config";

const MessagePartSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("text"), id: z.string(), text: z.string().max(MAX_MESSAGE_LENGTH) }),
  z.object({ type: z.literal("tool-call"), id: z.string(), toolCallId: z.string(), name: z.string() }).passthrough(),
  z.object({ type: z.literal("tool-result"), id: z.string(), toolCallId: z.string() }).passthrough(),
  z.object({ type: z.literal("buttons"), id: z.string(), buttons: z.array(z.object({ id: z.string(), label: z.string() }).passthrough()) }),
]);

export const ChatMessageSchema = z.object({
  id: z.string(),
  role: z.enum(["user", "assistant", "system", "tool"]),
  parts: z.array(MessagePartSchema),
  createdAt: z.string().optional(),
  status: z.enum(["streaming", "complete", "error"]).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const ContextSchema = z.object({
  address: z.string().nullable().optional(),
  network: z.enum(["devnet", "mainnet-beta"]).optional(),
  mode: z.enum(["balance", "send", "network"]).nullable().optional(),
  isMainnet: z.boolean().optional(),
  walletAuth: WalletAuthPayloadSchema.optional(),
});

export const RequestSchema = z.object({
  protocolVersion: z.string(),
  messages: z.array(ChatMessageSchema).max(MAX_REQUEST_MESSAGES, "Histórico da conversa muito longo."),
  context: ContextSchema.optional(),
});

export type AssistantContext = z.infer<typeof ContextSchema> & {
  authenticatedAddress?: string;
  authenticatedNetwork?: "devnet" | "mainnet-beta";
  walletSessionId?: string;
};
export type AssistantMessage = z.infer<typeof ChatMessageSchema>;
