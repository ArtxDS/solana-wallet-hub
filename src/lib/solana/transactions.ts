import {
  Connection,
  LAMPORTS_PER_SOL,
  ParsedTransactionWithMeta,
  PublicKey,
  SystemProgram,
  TransactionMessage,
  VersionedTransaction,
} from "@solana/web3.js";
import { getSolanaErrorMessage } from "./errors";

export async function createSolTransferTransaction(
  connection: Connection,
  fromPubkey: PublicKey,
  toPubkey: PublicKey,
  lamports: number
): Promise<{ transaction: VersionedTransaction; estimatedFee: number }> {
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

    return { transaction, estimatedFee };
  } catch (error) {
    throw new Error(getSolanaErrorMessage(error));
  }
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
  const { transaction } = await createSolTransferTransaction(
    connection,
    fromPubkey,
    toPubkey,
    lamports
  );

  const simulation = await connection.simulateTransaction(transaction);
  if (simulation.value.err) {
    throw new Error('A simulação da transação falhou.');
  }

  onBeforeSign?.();

  const signature = await sendTransaction(transaction, connection);

  const latestBlockhash = await connection.getLatestBlockhash();
  await connection.confirmTransaction(
    { signature, ...latestBlockhash },
    'confirmed'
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
