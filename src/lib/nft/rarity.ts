export type NftRaritySource =
  | "ME"
  | "MoonRank"
  | "HowRare"
  | "";

export type NftRarity = {
  rank: number;
  total: number | null;
  source: NftRaritySource;
};

const MAGIC_EDEN_API_URL = "https://api-mainnet.magiceden.dev/v2";
const MAGIC_EDEN_TIMEOUT_MS = 5_000;
const COMPUTED_RARITY_TIMEOUT_MS = 25_000;

type MagicEdenRarity = {
  howrare?: { rank?: number };
  moonrank?: { rank?: number };
  meInstant?: { rank?: number };
  merarity?: { rank?: number };
};

type MagicEdenListing = {
  tokenMint?: string;
  rarity?: MagicEdenRarity | null;
};

function readRank(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return null;
  }
  return value;
}

export async function fetchMagicEdenRarity(
  mint: string,
): Promise<NftRarity | null> {
  const response = await fetch(
    `${MAGIC_EDEN_API_URL}/tokens/${encodeURIComponent(mint)}/listings`,
    {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(MAGIC_EDEN_TIMEOUT_MS),
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error(`Magic Eden respondeu ${response.status}.`);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    throw new Error("Resposta inválida da Magic Eden.", { cause: error });
  }

  if (!Array.isArray(payload) || payload.length === 0) {
    return null;
  }

  const listings = payload.filter(
    (item): item is MagicEdenListing =>
      typeof item === "object" && item !== null,
  );
  const listing =
    listings.find((item) => item.tokenMint === mint) ?? listings[0];

  if (!listing?.rarity) {
    return null;
  }

  const meInstantRank = readRank(listing.rarity.meInstant?.rank);
  if (meInstantRank !== null) {
    return { rank: meInstantRank, total: null, source: "ME" };
  }

  const merarityRank = readRank(listing.rarity.merarity?.rank);
  if (merarityRank !== null) {
    return { rank: merarityRank, total: null, source: "ME" };
  }

  const moonrankRank = readRank(listing.rarity.moonrank?.rank);
  if (moonrankRank !== null) {
    return { rank: moonrankRank, total: null, source: "MoonRank" };
  }

  const howrareRank = readRank(listing.rarity.howrare?.rank);
  if (howrareRank !== null) {
    return { rank: howrareRank, total: null, source: "HowRare" };
  }

  return null;
}

export async function fetchComputedNftRarity(
  mint: string,
  network: string,
): Promise<NftRarity | null> {
  const params = new URLSearchParams({ mint, network });
  const response = await fetch(`/api/nft/rarity?${params.toString()}`, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(COMPUTED_RARITY_TIMEOUT_MS),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Cálculo de raridade respondeu ${response.status}.`);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    throw new Error("Resposta inválida do cálculo de raridade.", {
      cause: error,
    });
  }

  if (typeof payload !== "object" || payload === null) {
    return null;
  }

  const rank = readRank((payload as { rank?: unknown }).rank);
  if (rank === null) {
    return null;
  }

  const rawTotal = (payload as { total?: unknown }).total;
  const total =
    typeof rawTotal === "number" &&
    Number.isFinite(rawTotal) &&
    rawTotal > 0
      ? rawTotal
      : null;

  return { rank, total, source: "" };
}

export async function resolveNftRarity(
  mint: string,
  network: string,
): Promise<NftRarity | null> {
  if (network !== "mainnet-beta") {
    return null;
  }

  let magicEdenError: unknown = null;

  try {
    const rarity = await fetchMagicEdenRarity(mint);
    if (rarity) {
      return rarity;
    }
  } catch (error) {
    magicEdenError = error;
  }

  try {
    const computed = await fetchComputedNftRarity(mint, network);
    if (computed) {
      return computed;
    }
    if (magicEdenError) {
      throw magicEdenError;
    }
    return null;
  } catch (error) {
    if (magicEdenError) {
      throw magicEdenError;
    }
    throw error;
  }
}
