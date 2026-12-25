import { Commitment, Connection, type ConnectionConfig } from "@solana/web3.js";

export function createServerConnection(
  rpcUrl: string,
  commitment: Commitment = "confirmed",
  signal?: AbortSignal,
): Connection {
  if (!signal) {
    return new Connection(rpcUrl, commitment);
  }

  return new Connection(rpcUrl, {
    commitment,
    fetch: (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) =>
      fetch(input, { ...init, signal }),
    httpHeaders: {},
  } satisfies ConnectionConfig);
}
