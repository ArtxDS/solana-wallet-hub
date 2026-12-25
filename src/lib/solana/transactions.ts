import {
  type BlockhashWithExpiryBlockHeight,
  Connection,
  LAMPORTS_PER_SOL,
  ParsedTransactionWithMeta,
  PublicKey,
  SystemProgram,
  TransactionMessage,
  VersionedTransaction,
} from "@solana/web3.js";
import { getSolanaErrorMessage } from "./errors";

const CONFIRMATION_TIMEOUT_MS = 120_000;
const CONFIRMATION_POLL_MS = 1_500;
// Tolerates RPC nodes that are a few blocks behind each other.
const EXPIRY_MARGIN_BLOCKS = 10;

export async function createSolTransferTransaction(
  connection: Connection,
  fromPubkey: PublicKey,
  toPubkey: PublicKey,
  lamports: number
): Promise<{
  transaction: VersionedTransaction;
  estimatedFee: number;
  latestBlockhash: BlockhashWithExpiryBlockHeight;
}> {
  try {
    const latestBlockhash = await connection.getLatestBlockhash();

    const message = new TransactionMessage({
      payerKey: fromPubkey,
      recentBlockhash: latestBlockhash.blockhash,
      instructions: [
        SystemProgram.transfer({
          fromPubkey,
          toPubkey,
          lamports,
        }),
      ],
    }).compileToV0Message();

    const feeMessage = message;
    const feeCalculator = await connection.getFeeForMessage(feeMessage);
    const estimatedFee = feeCalculator.value || 5000;

    const transaction = new VersionedTransaction(message);

    return { transaction, estimatedFee, latestBlockhash };
  } catch (error) {
    throw new Error(getSolanaErrorMessage(error));
  }
}

async function readTransferStatus(
  connection: Connection,
  signature: string,
  lastValidBlockHeight: number,
): Promise<"pending" | "confirmed" | "failed" | "expired"> {
  // Read the height first: a status still missing after it passed is final.
  const blockHeight = await connection.getBlockHeight("confirmed");
  const { value } = await connection.getSignatureStatuses([signature]);
  const status = value[0];

  if (status?.err) return "failed";
  if (
    status?.confirmationStatus === "confirmed" ||
    status?.confirmationStatus === "finalized"
  ) {
    return "confirmed";
  }
  return blockHeight > lastValidBlockHeight + EXPIRY_MARGIN_BLOCKS
    ? "expired"
    : "pending";
}

// Polls over HTTP because the RPC proxy has no WebSocket. An RPC hiccup must not
// look like a failed transfer, or the user could send the same amount again.
async function waitForConfirmation(
  connection: Connection,
  signature: string,
  lastValidBlockHeight: number,
): Promise<void> {
  const deadline = Date.now() + CONFIRMATION_TIMEOUT_MS;

  while (Date.now() < deadline) {
    const status = await readTransferStatus(
      connection,
      signature,
      lastValidBlockHeight,
    ).catch(() => "pending" as const);

    if (status === "confirmed") return;
    if (status === "failed") {
      throw new Error("A transação foi enviada, mas falhou na rede.");
    }
    if (status === "expired") {
      throw new Error("Transaction expired: block height exceeded.");
    }
    await new Promise((resolve) => setTimeout(resolve, CONFIRMATION_POLL_MS));
  }

  throw new Error("Transaction confirmation timed out.");
}

export async function executeSolTransfer(
  connection: Connection,
  fromPubkey: PublicKey,
  toPubkey: PublicKey,
  lamports: number,
  sendTransaction: (
    transaction: VersionedTransaction,
    connection: Connection,
  ) => Promise<string>,
  onBeforeSign?: () => void
): Promise<string> {
  const { transaction, latestBlockhash } = await createSolTransferTransaction(
    connection,
    fromPubkey,
    toPubkey,
    lamports
  );

  const simulation = await connection.simulateTransaction(transaction);
  if (simulation.value.err) {
    throw new Error(
      `A simulação da transação falhou. ${JSON.stringify(simulation.value.err)}`,
    );
  }

  onBeforeSign?.();

  const signature = await sendTransaction(transaction, connection);

  await waitForConfirmation(
    connection,
    signature,
    latestBlockhash.lastValidBlockHeight,
  );

  return signature;
}

export async function fetchBalanceSol(
  connection: Connection,
  address: string,
): Promise<number> {
  const lamports = await connection.getBalance(
    new PublicKey(address),
    'confirmed'
  );
  return lamports / LAMPORTS_PER_SOL;
}

export type RecentTransaction = {
  signature: string;
  slot: number;
  blockTime: number | null;
  status: 'success' | 'failed';
  details: ParsedTransactionWithMeta;
};

export const MAX_SUPPORTED_TRANSACTION_VERSION = 1;

export async function fetchRecentTransactions(
  connection: Connection,
  address: string,
  limit: number,
): Promise<RecentTransaction[]> {
  const pubkey = new PublicKey(address);

  const signatures = await connection.getSignaturesForAddress(pubkey, {
    limit,
  });

  if (signatures.length === 0) return [];

  const transactions = await connection.getParsedTransactions(
    signatures.map((signature) => signature.signature),
    { maxSupportedTransactionVersion: MAX_SUPPORTED_TRANSACTION_VERSION },
  );

  return signatures
    .map((signatureInfo, index) => ({
      signature: signatureInfo.signature,
      slot: signatureInfo.slot,
      blockTime: signatureInfo.blockTime ?? null,
      status: (signatureInfo.err ? 'failed' : 'success') as
        | 'success'
        | 'failed',
      details: transactions[index] as ParsedTransactionWithMeta,
    }))
    .filter((transaction) => transaction.details !== null);
}
