import { z } from "zod";

export const toolInputSchemas = {
  get_balance: z.object({ address: z.string().min(1).optional() }).strict(),
  get_recent_transactions: z.object({ address: z.string().min(1).optional(), limit: z.number().int().optional() }).strict(),
  explain_transaction: z.object({ signature: z.string().min(1).max(100) }).strict(),
  get_network_status: z.object({}).strict(),
  request_devnet_faucet: z.object({ address: z.string().min(1).optional() }).strict(),
  prepare_transfer: z.object({ to: z.string().min(1), amountSol: z.number().finite().positive() }).strict(),
};
