// What the network charges per signature. A SOL transfer has a single one.
export const BASE_FEE_LAMPORTS = 5000;
const DEFAULT_COMPUTE_UNITS = 200_000;
const MICRO_LAMPORTS_PER_LAMPORT = 1_000_000;

// The RPC reports priority fees in micro-lamports per compute unit, so they need
// a compute budget to become lamports. Uses the network default per instruction.
export function averageFeeLamports(
  fees: ReadonlyArray<{ prioritizationFee: number }>,
): number {
  if (fees.length === 0) return BASE_FEE_LAMPORTS;

  const averagePrice =
    fees.reduce((sum, entry) => sum + entry.prioritizationFee, 0) / fees.length;

  return (
    BASE_FEE_LAMPORTS +
    (averagePrice * DEFAULT_COMPUTE_UNITS) / MICRO_LAMPORTS_PER_LAMPORT
  );
}
