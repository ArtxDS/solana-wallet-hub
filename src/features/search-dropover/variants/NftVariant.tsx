"use client";

import { useConnection } from "@solana/wallet-adapter-react";
import { useSolanaNetwork } from "@/providers/SolanaProvider";
import { getSolanaRpcUrlByName } from "@/lib/solana/config";
import {
  resolveNftRarity,
  type NftRarity,
} from "@/lib/nft/rarity";
import { PublicKey } from "@solana/web3.js";
import { shortenAddress } from "@/lib/solana/format";
import { Badge } from "@artxds/widget-kit";
import {
  BadgeCheck,
  ExternalLink,
  ImageIcon,
  Tag,
  Trophy,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import Image from "next/image";
import {
  AddressDisplay,
  DropoverSection,
  EmptyHint,
  InfoRow,
  InspectorHeader,
  NetworkBadge,
  SkeletonBlock,
} from "../components/DropoverUI";
import type { DropoverVariantProps } from "../types";

type DasAsset = {
  id?: string;
  content?: {
    metadata?: {
      name?: string;
      symbol?: string;
      attributes?: Array<{ trait_type?: string; value?: string | number }>;
    };
    links?: { image?: string };
  };
  grouping?: Array<{ group_key?: string; group_value?: string }>;
  ownership?: { owner?: string };
  token_info?: {
    supply?: number;
    decimals?: number;
    symbol?: string;
  };
};

type MintData = {
  decimals: number;
  supply: number;
  mintAuthority: string | null;
  freezeAuthority: string | null;
  isNftLike: boolean;
};

function isValidPublicKey(value: string): boolean {
  try {
    const key = new PublicKey(value);
    return key.toBase58().length > 0;
  } catch {
    return false;
  }
}

function formatRarityRank(rank: number): string {
  return rank.toLocaleString("pt-BR");
}

function getRarityLabel(rarity: NftRarity | null | undefined): string {
  if (!rarity) return "Raridade —";
  return `Raridade #${formatRarityRank(rarity.rank)}`;
}

function readU64LE(bytes: Uint8Array, offset: number): number {
  let value = 0;
  for (let i = 7; i >= 0; i -= 1) {
    value = value * 256 + bytes[offset + i];
  }
  return value;
}

function parseMint(data: Uint8Array): MintData | null {
  if (data.length < 82) return null;
  const mintAuthorityOption = new DataView(data.buffer).getUint32(0, true);
  const mintAuthority =
    mintAuthorityOption === 1
      ? new PublicKey(data.slice(4, 36)).toBase58()
      : null;
  const supply = readU64LE(data, 36);
  const decimals = data[44];
  const freezeOption = new DataView(data.buffer).getUint32(46, true);
  const freezeAuthority =
    freezeOption === 1 ? new PublicKey(data.slice(50, 82)).toBase58() : null;

  return {
    decimals,
    supply,
    mintAuthority,
    freezeAuthority,
    isNftLike: supply === 1 && decimals === 0,
  };
}

async function fetchDasAsset(
  rpcUrl: string,
  mint: string,
): Promise<DasAsset | null> {
  try {
    const response = await fetch(rpcUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: "get-asset",
        method: "getAsset",
        params: { id: mint },
      }),
      signal: AbortSignal.timeout(7_000),
    });
    const payload = (await response.json()) as {
      result?: DasAsset;
      error?: unknown;
    };
    if (response.ok && !payload.error && payload.result) {
      return payload.result;
    }
  } catch {}
  return null;
}

export function NftVariant({ query, onBack, onReady }: DropoverVariantProps) {
  const { connection } = useConnection();
  const { network, networkLabel } = useSolanaNetwork();
  const mint = query.trim();

  const canResolveRarity =
    network === "mainnet-beta" && mint.length > 0 && isValidPublicKey(mint);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["nft-inspector", network, mint],
    queryFn: async (): Promise<{
      mintData: MintData | null;
      asset: DasAsset | null;
      owner: string | null;
    }> => {
      const pubkey = new PublicKey(mint);
      const info = await connection.getAccountInfo(pubkey, "confirmed");
      let mintData: MintData | null = null;
      const tokenPrograms = new Set([
        "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
        "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
      ]);
      if (info && tokenPrograms.has(info.owner.toBase58())) {
        mintData = parseMint(new Uint8Array(info.data));
      }

      const rpcUrl = getSolanaRpcUrlByName(network);
      const asset = await fetchDasAsset(rpcUrl, mint);

      let owner: string | null = asset?.ownership?.owner ?? null;
      if (!owner) {
        try {
          const largest = await connection.getTokenLargestAccounts(pubkey, "confirmed");
          const largestAccount = largest.value?.[0]?.address;
          if (largestAccount) {
            const accountInfo = await connection.getParsedAccountInfo(
              largestAccount,
              "confirmed",
            );
            const parsed = accountInfo.value?.data as
              | { parsed?: { info?: { owner?: string } } }
              | undefined;
            owner = parsed?.parsed?.info?.owner ?? null;
          }
        } catch {
          owner = null;
        }
      }

      return { mintData, asset, owner };
    },
    enabled: !!mint,
    staleTime: 60_000,
    retry: 1,
  });

  const { data: rarity } = useQuery({
    queryKey: ["nft-rarity", network, mint],
    queryFn: () => resolveNftRarity(mint, network),
    enabled: canResolveRarity,
    staleTime: 5 * 60_000,
    retry: 1,
  });

  const mintData = data?.mintData ?? null;
  const asset = data?.asset ?? null;
  const owner = data?.owner ?? asset?.ownership?.owner ?? null;

  const name =
    asset?.content?.metadata?.name?.trim() ||
    asset?.token_info?.symbol?.trim() ||
    null;
  const symbol =
    asset?.token_info?.symbol?.trim() ||
    asset?.content?.metadata?.symbol?.trim() ||
    null;
  const image = asset?.content?.links?.image || null;
  const [imageLoaded, setImageLoaded] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setImageLoaded(false);
  }, [image]);
  const collection =
    asset?.grouping?.find((group) => group.group_key === "collection")
      ?.group_value ?? null;
  const supply = asset?.token_info?.supply ?? mintData?.supply ?? null;
  const decimals = asset?.token_info?.decimals ?? mintData?.decimals ?? null;
  const traits = asset?.content?.metadata?.attributes ?? [];

  useEffect(() => {
    if (!isLoading) {
      onReady?.();
    }
  }, [isLoading, onReady]);

  let fallback: React.ReactNode = null;
  if (isLoading) {
    fallback = (
      <div className="sd-loading-section">
        <SkeletonBlock className="h-3 w-28" />
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className="sd-loading-row">
            <SkeletonBlock className="h-8 w-8" rounded="rounded-full" />
            <span className="sd-loading-row-copy">
              <SkeletonBlock className="h-3 w-36" />
              <SkeletonBlock className="h-2.5 w-24" />
            </span>
            <SkeletonBlock className="h-3 w-16" />
          </div>
        ))}
      </div>
    );
  } else if (isError) {
    fallback = (
      <EmptyHint icon={ImageIcon}>
        Não foi possível consultar este ativo.
      </EmptyHint>
    );
  } else if (!mintData && !asset) {
    fallback = (
      <EmptyHint icon={ImageIcon}>
        Conta não encontrada ou não é um mint de token na rede {networkLabel}.
      </EmptyHint>
    );
  }

  return (
    <div className="sd-variant">
      <InspectorHeader
        onBack={onBack}
        typeLabel="NFT / Token"
        tone="purple"
        badges={
          <>
            <Badge tone="amber">
              <Trophy size={11} aria-hidden="true" />
              {getRarityLabel(rarity)}
             
            </Badge>
            <NetworkBadge />
          </>
        }
      />

      {fallback ?? (
        <>
          <div className="sd-nft-hero">
            <div className="sd-nft-art" role="img" aria-label="Prévia do ativo">
              <span className="sd-nft-art-glow" aria-hidden="true" />
              {image ? (
                <>
                  <Image
                    src={image}
                    alt={name ?? "Ativo"}
                    width={112}
                    height={112}
                    className="sd-nft-image"
                    unoptimized
                    onLoad={() => setImageLoaded(true)}
                  />
                  {!imageLoaded ? (
                    <SkeletonBlock
                      className="absolute inset-0 z-[2] h-full w-full"
                      rounded="rounded-[17px]"
                    />
                  ) : null}
                </>
              ) : (
                <span className="solana-mark-bars" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
              )}

            </div>

            <div className="sd-nft-identity">
              {asset ? (
                <Badge tone="green">
                  <BadgeCheck size={11} aria-hidden="true" />
                  {collection ? "Coleção verificada" : "Ativo on-chain"}
                </Badge>
              ) : (
                <Badge tone="muted">Metadados indisponíveis</Badge>
              )}
              <h2 className="sd-identity-title">
                {name ?? symbol ?? "Ativo Solana"}
              </h2>
              <p className="sd-muted">
                {collection
                  ? `Coleção: ${shortenAddress(collection, 5)}`
                  : "Identidade resolvida a partir dos dados on-chain disponíveis."}
              </p>
              <div className="sd-chip-row">
                {symbol ? <span className="sd-chip">{symbol}</span> : null}
                {mintData?.isNftLike ? (
                  <span className="sd-chip">NFT</span>
                ) : (
                  <span className="sd-chip">SPL</span>
                )}
                {supply !== null ? (
                  <span className="sd-chip">
                    Supply {supply.toLocaleString("pt-BR")}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="sd-metric-grid">
            <div className="sd-metric-card">
              <span className="sd-label">Supply total</span>
              <strong className="sd-metric-value">
                {supply === null ? "—" : supply.toLocaleString("pt-BR")}
              </strong>
            </div>
            <div className="sd-metric-card">
              <span className="sd-label">Decimais</span>
              <strong className="sd-metric-value">
                {decimals === null ? "—" : decimals}
              </strong>
            </div>

          </div>

          {traits.length > 0 ? (
            <DropoverSection title="Atributos" meta={`${traits.length}`}>
              <div className="sd-trait-scroll">
                {traits.map((trait, index) => (
                  <div key={`${trait.trait_type}-${index}`} className="sd-trait-chip">
                    <span className="sd-trait-chip-icon" aria-hidden="true">
                      <Tag size={10} />
                    </span>
                    <span className="sd-trait-chip-copy">
                      <span className="sd-trait-chip-label">
                        {trait.trait_type ?? "Atributo"}
                      </span>
                      <strong className="sd-trait-chip-value">
                        {String(trait.value ?? "—")}
                      </strong>
                    </span>
                  </div>
                ))}
              </div>
            </DropoverSection>
          ) : null}

          <DropoverSection title="Dados on-chain">
            <div className="sd-info-list">
              <InfoRow
                label="Endereço de mint"
                value={<AddressDisplay address={mint} />}
                mono
              />
              <InfoRow
                label="Proprietário atual"
                value={
                  owner ? (
                    <AddressDisplay address={owner} />
                  ) : (
                    "—"
                  )
                }
                mono
              />
              <InfoRow
                label="Mint authority"
                value={
                  mintData?.mintAuthority
                    ? shortenAddress(mintData.mintAuthority, 6)
                    : "—"
                }
                mono
              />
              <InfoRow
                label="Freeze authority"
                value={
                  mintData?.freezeAuthority
                    ? shortenAddress(mintData.freezeAuthority, 6)
                    : "Nenhuma"
                }
                mono
              />
              <InfoRow label="Padrão" value={asset ? "Metaplex" : "SPL Token"} />
            </div>
          </DropoverSection>

          <div className="sd-actions-row">
            <a
              href={`https://solscan.io/token/${mint}`}
              target="_blank"
              rel="noreferrer noopener"
              className="sd-action-button"
            >
              <ExternalLink size={14} aria-hidden="true" />
              Ver no Solscan
            </a>
            <a
              href={`https://magiceden.io/item-details/${mint}`}
              target="_blank"
              rel="noreferrer noopener"
              className="sd-action-button"
            >
              <ExternalLink size={14} aria-hidden="true" />
              Ver no Magic Eden
            </a>
          </div>
        </>
      )}
    </div>
  );
}
