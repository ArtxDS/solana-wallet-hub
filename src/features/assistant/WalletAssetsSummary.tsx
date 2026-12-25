"use client";

import { useEffect, useState } from "react";
import { useToast } from "@artxds/widget-kit";
import { useSolanaBalance } from "@/hooks/useSolanaBalance";
import { useSolPrice } from "@/hooks/useSolPrice";
import { useWalletAssets } from "@/hooks/useWalletAssets";
import { formatTokenAmount, formatUsdValue } from "@/lib/solana/format";
import Image from "next/image";

function shortMint(mint: string) {
  return `${mint.slice(0, 4)}…${mint.slice(-4)}`;
}

export function WalletAssetsSummary({ address, network, isMainnet }: {
  address: string;
  network: string;
  isMainnet: boolean;
}) {
  const { showToast } = useToast();
  const { balance, isLoading: isSolLoading, error: balanceError } = useSolanaBalance(address);
  const { priceUsd: solPriceUsd } = useSolPrice();
  const { data, isLoading, isError } = useWalletAssets(address, network, {
    refetchInterval: 30_000,
  });
  const [failedImageKeys, setFailedImageKeys] = useState<Set<string>>(() => new Set());
  const imageKey = (mint: string) => `${address}:${network}:${mint}`;

  const assets = data?.filter((asset) => !failedImageKeys.has(imageKey(asset.mint)));
  const hasError = isError || Boolean(balanceError);

  useEffect(() => {
    if (hasError) {
      showToast({
        variant: "error",
        title: "Ativos da carteira",
        description: "Não consegui carregar os ativos agora. Tente novamente em instantes.",
      });
    }
  }, [hasError, showToast]);

  return (
    <section className="assistant-assets-card" aria-label="Ativos da carteira">
      <div className="assistant-assets-heading">
        <span>Seus ativos</span>
        <span className="assistant-assets-network">{isMainnet ? "Mainnet" : "Devnet"}</span>
      </div>

      {hasError ? (
        <p className="assistant-assets-state">Não consegui carregar os ativos agora. Tente de novo em instantes.</p>
      ) : (
        <div className="assistant-assets-list">
          <div className="assistant-asset-row">
            <div className="" aria-hidden="true">
              <Image src="https://assets.coingecko.com/coins/images/4128/large/solana.png?1696501504" alt="Solana" width={24} height={24} />
            </div>
            <div className="assistant-asset-label">
              <strong>SOL</strong>
              <span>Solana</span>
            </div>
            <div className="assistant-asset-amount">
              <strong>{isSolLoading || balance === null ? "Carregando…" : formatTokenAmount(balance, 9)}</strong>
              {isMainnet && balance !== null && solPriceUsd !== null && (
                <span>{formatUsdValue(balance * solPriceUsd)}</span>
              )}
            </div>
          </div>

          {isLoading ? (
            <p className="assistant-assets-state">Buscando seus tokens…</p>
          ) : assets?.map((asset) => (
            <div className="assistant-asset-row" key={asset.mint}>
              {asset.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  className="assistant-asset-icon"
                  src={asset.image}
                  alt=""
                  onError={() => {
                    setFailedImageKeys((current) => {
                      const key = imageKey(asset.mint);
                      if (current.has(key)) return current;
                      const next = new Set(current);
                      next.add(key);
                      return next;
                    });
                  }}
                />
              ) : (
                <div className="assistant-asset-icon assistant-asset-fallback" aria-hidden="true">
                  {(asset.symbol || asset.name || "T").slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="assistant-asset-label">
                <strong>{asset.symbol || shortMint(asset.mint)}</strong>
                <span>{asset.symbol ? asset.name : shortMint(asset.mint)}</span>
              </div>
              <div className="assistant-asset-amount">
                <strong>{formatTokenAmount(asset.amount, asset.decimals)}</strong>
                {isMainnet && asset.valueUsd !== null && <span>{formatUsdValue(asset.valueUsd)}</span>}
              </div>
            </div>
          ))}

          {!isLoading && assets?.length === 0 && (
            <p className="assistant-assets-state">Nenhum token SPL nesta carteira.</p>
          )}
        </div>
      )}
      {!isMainnet && <p className="assistant-assets-note">Valores em dólar não são exibidos na Devnet.</p>}
    </section>
  );
}
