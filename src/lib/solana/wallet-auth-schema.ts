import { z } from "zod";

export const WalletAuthPayloadSchema = z.object({
  address: z.string().min(1),
  network: z.enum(["devnet", "mainnet-beta"]),
  message: z.string().min(1).max(1000),
  signature: z.string().min(1).max(200),
  issuedAt: z.number().int().nonnegative(),
  nonce: z.string().min(8).max(128),
}).strict();
