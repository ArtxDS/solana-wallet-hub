import "server-only";
import { PublicKey } from "@solana/web3.js";
import { z } from "zod";
import { getSolanaRpcUrlByName } from "@/lib/solana/config";
import { ServiceError } from "@/services/errors";

const DAS_TIMEOUT_MS = 7_000;
const PAGE_LIMIT = 1_000;
const PAGE_BATCH_SIZE = 4;
const MAX_COLLECTION_PAGES = 20;
const COLLECTION_CACHE_TTL_MS = 60 * 60 * 1_000;
const MAX_CACHED_COLLECTIONS = 25;

type DasAttribute = {
  trait_type?: string;
  value?: string | number;
};

export type DasAsset = {
  id?: string;
  content?: {
    metadata?: {
      attributes?: DasAttribute[];
    };
  };
  grouping?: Array<{ group_key?: string; group_value?: string }>;
};

type CollectionRarity = {
  ranks: Map<string, number>;
  total: number;
  expiresAt: number;
};

type ComputedRarity = {
  ranks: Map<string, number>;
  total: number;
};

type NftRarityInput = {
  mint: string | null;
  network: string | null;
};

const globalForNftRarity = globalThis as typeof globalThis & {
  __nftRarityCache?: Map<string, CollectionRarity>;
  __nftRarityInflight?: Map<string, Promise<CollectionRarity | null>>;
};

const collectionCache =
  globalForNftRarity.__nftRarityCache ??
  new Map<string, CollectionRarity>();
const collectionInflight =
  globalForNftRarity.__nftRarityInflight ??
  new Map<string, Promise<CollectionRarity | null>>();

globalForNftRarity.__nftRarityCache = collectionCache;
globalForNftRarity.__nftRarityInflight = collectionInflight;

const requestSchema = z.object({
  mint: z.string().min(1),
  network: z.enum(["mainnet-beta", "devnet"]),
});

export class NftRarityQueryError extends ServiceError {
  constructor(
    message: string,
    status: 400 | 502,
    options?: { cause?: unknown },
  ) {
    super(message, status, undefined, options);
    this.name = "NftRarityQueryError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isDasAsset(value: unknown): value is DasAsset {
  return isRecord(value);
}

async function dasRequest(
  rpcUrl: string,
  method: string,
  params: unknown,
): Promise<unknown> {
  let response: Response;

  try {
    response = await fetch(rpcUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: "nft-rarity",
        method,
        params,
      }),
      signal: AbortSignal.timeout(DAS_TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (error) {
    throw new NftRarityQueryError(
      "Não foi possível consultar a raridade.",
      502,
      { cause: error },
    );
  }

  if (!response.ok) {
    throw new NftRarityQueryError(
      "Não foi possível consultar a raridade.",
      502,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    throw new NftRarityQueryError(
      "Não foi possível consultar a raridade.",
      502,
      { cause: error },
    );
  }

  if (!isRecord(payload) || payload.error || !payload.result) {
    throw new NftRarityQueryError(
      "Não foi possível consultar a raridade.",
      502,
    );
  }

  return payload.result;
}

async function fetchDasAsset(
  rpcUrl: string,
  mint: string,
): Promise<DasAsset | null> {
  const result = await dasRequest(rpcUrl, "getAsset", {
    id: mint,
    options: { showUnverifiedCollections: true },
  });

  if (!isDasAsset(result)) return null;
  return result;
}

async function fetchCollectionPage(
  rpcUrl: string,
  collection: string,
  page: number,
): Promise<DasAsset[]> {
  const result = await dasRequest(rpcUrl, "getAssetsByGroup", {
    groupKey: "collection",
    groupValue: collection,
    page,
    limit: PAGE_LIMIT,
    options: { showUnverifiedCollections: true },
  });

  if (!isRecord(result) || !Array.isArray(result.items)) {
    throw new NftRarityQueryError(
      "Não foi possível consultar a raridade.",
      502,
    );
  }

  return result.items.filter(isDasAsset);
}

async function fetchCollectionAssets(
  rpcUrl: string,
  collection: string,
): Promise<DasAsset[] | null> {
  const assets = new Map<string, DasAsset>();
  let page = 1;

  while (page <= MAX_COLLECTION_PAGES) {
    const remaining = MAX_COLLECTION_PAGES - page + 1;
    const batchSize = Math.min(PAGE_BATCH_SIZE, remaining);
    const pages = Array.from({ length: batchSize }, (_, index) => page + index);
    const results = await Promise.all(
      pages.map((currentPage) =>
        fetchCollectionPage(rpcUrl, collection, currentPage),
      ),
    );

    let reachedEnd = false;
    for (const items of results) {
      for (const asset of items) {
        if (asset.id) {
          assets.set(asset.id, asset);
        }
      }
      if (items.length < PAGE_LIMIT) {
        reachedEnd = true;
      }
    }

    if (reachedEnd) {
      return [...assets.values()];
    }

    page += batchSize;
  }

  return null;
}

export function computeRarityRanks(
  items: DasAsset[],
): ComputedRarity | null {
  const assets = items.filter(
    (item): item is DasAsset & { id: string } =>
      typeof item.id === "string" && item.id.length > 0,
  );

  if (assets.length === 0) return null;

  const total = assets.length;
  const traitTypes = new Set<string>();
  const presentCounts = new Map<string, number>();
  const attributesByAsset = new Map<
    string,
    Array<{ traitType: string; value: string }>
  >();

  for (const asset of assets) {
    const rawAttributes = asset.content?.metadata?.attributes;
    const attributes = (Array.isArray(rawAttributes) ? rawAttributes : [])
      .filter(
        (
          attribute,
        ): attribute is { trait_type: string; value: string | number } =>
          typeof attribute.trait_type === "string" &&
          attribute.trait_type.length > 0 &&
          attribute.value !== undefined &&
          attribute.value !== null,
      )
      .map((attribute) => ({
        traitType: attribute.trait_type,
        value: String(attribute.value),
      }));

    attributesByAsset.set(asset.id, attributes);

    for (const attribute of attributes) {
      traitTypes.add(attribute.traitType);
      const key = `${attribute.traitType}\u0000${attribute.value}`;
      presentCounts.set(key, (presentCounts.get(key) ?? 0) + 1);
    }
  }

  const nullCounts = new Map<string, number>();

  for (const asset of assets) {
    const attributes = attributesByAsset.get(asset.id) ?? [];
    const presentTypes = new Set(
      attributes.map((attribute) => attribute.traitType),
    );

    for (const traitType of traitTypes) {
      if (presentTypes.has(traitType)) continue;
      nullCounts.set(traitType, (nullCounts.get(traitType) ?? 0) + 1);
    }
  }

  const scored = assets.map((asset) => {
    const attributes = attributesByAsset.get(asset.id) ?? [];
    const presentTypes = new Set(
      attributes.map((attribute) => attribute.traitType),
    );
    let logScore = 0;

    for (const attribute of attributes) {
      const count =
        presentCounts.get(
          `${attribute.traitType}\u0000${attribute.value}`,
        ) ?? 0;
      logScore += Math.log(Math.max(count, 1) / total);
    }

    for (const traitType of traitTypes) {
      if (presentTypes.has(traitType)) continue;
      const count = nullCounts.get(traitType) ?? 0;
      logScore += Math.log(Math.max(count, 1) / total);
    }

    return { id: asset.id, logScore };
  });

  scored.sort((a, b) => a.logScore - b.logScore);

  const ranks = new Map<string, number>();
  for (const [index, entry] of scored.entries()) {
    ranks.set(entry.id, index + 1);
  }

  return { ranks, total };
}

function storeCollectionRarity(
  collection: string,
  rarity: ComputedRarity,
): CollectionRarity {
  if (
    !collectionCache.has(collection) &&
    collectionCache.size >= MAX_CACHED_COLLECTIONS
  ) {
    const oldest = collectionCache.keys().next().value;
    if (oldest !== undefined) {
      collectionCache.delete(oldest);
    }
  }

  const entry: CollectionRarity = {
    ranks: rarity.ranks,
    total: rarity.total,
    expiresAt: Date.now() + COLLECTION_CACHE_TTL_MS,
  };

  collectionCache.set(collection, entry);
  return entry;
}

async function getCollectionRarity(
  rpcUrl: string,
  collection: string,
): Promise<CollectionRarity | null> {
  const cached = collectionCache.get(collection);
  if (cached && cached.expiresAt > Date.now()) {
    return cached;
  }
  if (cached) {
    collectionCache.delete(collection);
  }

  const inflight = collectionInflight.get(collection);
  if (inflight) {
    return inflight;
  }

  const request = (async () => {
    const assets = await fetchCollectionAssets(rpcUrl, collection);
    if (!assets) return null;

    const computed = computeRarityRanks(assets);
    if (!computed) return null;

    return storeCollectionRarity(collection, computed);
  })();

  collectionInflight.set(collection, request);

  try {
    return await request;
  } finally {
    collectionInflight.delete(collection);
  }
}

export async function getNftRarity(
  input: NftRarityInput,
): Promise<{ rank: number; total: number } | null> {
  const parsed = requestSchema.safeParse(input);
  if (!parsed.success) {
    throw new NftRarityQueryError(
      "Informe um NFT e uma rede válidos.",
      400,
    );
  }

  let mint: PublicKey;
  try {
    mint = new PublicKey(parsed.data.mint);
  } catch {
    throw new NftRarityQueryError("Endereço de NFT inválido.", 400);
  }

  if (parsed.data.network !== "mainnet-beta") return null;

  const rpcUrl = getSolanaRpcUrlByName(parsed.data.network);
  const asset = await fetchDasAsset(rpcUrl, mint.toBase58());
  if (!asset) return null;

  const collection = asset.grouping?.find(
    (group) =>
      group.group_key === "collection" && typeof group.group_value === "string",
  )?.group_value;
  if (!collection) return null;

  const rarity = await getCollectionRarity(rpcUrl, collection);
  if (!rarity) return null;

  const rank = rarity.ranks.get(mint.toBase58());
  if (!rank) return null;

  return { rank, total: rarity.total };
}
