import {
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SendTransactionError,
  SystemProgram,
  Transaction,
} from "@solana/web3.js";
import bs58 from "bs58";
import { throwIfAborted } from "@/utils/timeout";
import { createServerConnection } from "./connection";

const MAX_DESTINATION_BALANCE_LAMPORTS = 0.5 * LAMPORTS_PER_SOL;
const FAUCET_RESERVE_LAMPORTS = 0.05 * LAMPORTS_PER_SOL;

export interface FaucetDispatchConfig {
  rpcUrl: string;
  secretKey: string;
  amountSol: number;
}

export interface FaucetDispatchResult {
  signature: string;
  amount: number;
}

export class FaucetError extends Error {
  constructor(
    message: string,
    public readonly code:
      | "BALANCE_TOO_HIGH"
      | "FAUCET_LOW_FUNDS"
      | "SEND_FAILED"
      | "CONFIRMATION_UNKNOWN"
      | "INVALID_KEYPAIR",
  ) {
    super(message);
    this.name = "FaucetError";
  }
}

function sendFailedError(): FaucetError {
  return new FaucetError("Não foi possível enviar SOL agora.", "SEND_FAILED");
}

function confirmationUnknownError(): FaucetError {
  return new FaucetError(
    "Não foi possível confirmar o envio.",
    "CONFIRMATION_UNKNOWN",
  );
}

export async function dispatchFaucetSol(
  recipient: PublicKey,
  config: FaucetDispatchConfig,
  signal?: AbortSignal,
): Promise<FaucetDispatchResult> {
  const amountLamports = Math.round(config.amountSol * LAMPORTS_PER_SOL);

  let faucetKeypair: Keypair;
  try {
    const raw = config.secretKey.trim().replace(/^["']|["']$/g, "");
    const secret = bs58.decode(raw);
    faucetKeypair = Keypair.fromSecretKey(secret);
  } catch {
    throw new FaucetError(
      "Faucet keypair is invalid.",
      "INVALID_KEYPAIR",
    );
  }

  const connection = createServerConnection(config.rpcUrl, "confirmed", signal);

  const recipientBalance = await connection.getBalance(recipient, "confirmed");
  if (recipientBalance >= MAX_DESTINATION_BALANCE_LAMPORTS) {
    throw new FaucetError(
      "Esta carteira já possui saldo suficiente para o faucet.",
      "BALANCE_TOO_HIGH",
    );
  }

  const faucetBalance = await connection.getBalance(
    faucetKeypair.publicKey,
    "confirmed",
  );
  if (faucetBalance < amountLamports + FAUCET_RESERVE_LAMPORTS) {
    throw new FaucetError("Faucet sem fundos no momento.", "FAUCET_LOW_FUNDS");
  }

  const { blockhash, lastValidBlockHeight } =
    await connection.getLatestBlockhash("confirmed");
  const transaction = new Transaction({
    feePayer: faucetKeypair.publicKey,
    blockhash,
    lastValidBlockHeight,
  }).add(
    SystemProgram.transfer({
      fromPubkey: faucetKeypair.publicKey,
      toPubkey: recipient,
      lamports: amountLamports,
    }),
  );
  transaction.sign(faucetKeypair);
  throwIfAborted(signal);

  // From here on the SOL may leave the faucet. Only report a plain failure when
  // the network says so, otherwise the caller could pay the same wallet twice.
  let signature: string;
  try {
    signature = await connection.sendRawTransaction(transaction.serialize(), {
      preflightCommitment: "confirmed",
    });
  } catch (error) {
    if (error instanceof SendTransactionError) throw sendFailedError();
    throw confirmationUnknownError();
  }

  let failedOnChain: boolean;
  try {
    const { value } = await connection.confirmTransaction(
      { signature, blockhash, lastValidBlockHeight },
      "confirmed",
    );
    failedOnChain = value.err !== null;
  } catch {
    throw confirmationUnknownError();
  }

  if (failedOnChain) throw sendFailedError();
  return { signature, amount: config.amountSol };
}
