"use client";

import { InstallWalletHint } from "@/components/ui/InstallWalletHint";
import type { WalletName } from "@solana/wallet-adapter-base";
import type { AssistantWalletOption } from "./lib/useAvailableWallets";

type AssistantWalletProvidersProps = {
  wallets: AssistantWalletOption[];
  onSelect: (name: WalletName) => void;
};

export function AssistantWalletProviders({
  wallets,
  onSelect,
}: AssistantWalletProvidersProps) {
  if (wallets.length === 0) {
    return (
      <div>
        <div className="assistant-wallet-empty">
          Nenhuma carteira Solana detectada neste navegador.
        </div>
        <InstallWalletHint />
      </div>
    );
  }

  return (
    <div className="assistant-wallet-provider-options">
      <p className="assistant-wallet-provider-hint">
        Encontramos estas carteiras instaladas. Escolha uma para conectar:
      </p>
      <div className="assistant-wallet-provider-list" aria-label="Provedores de carteira">
        {wallets.map((wallet) => (
          <button
            key={wallet.name}
            type="button"
            className="assistant-wallet-provider"
            onClick={() => onSelect(wallet.name)}
            aria-label={`Conectar com ${wallet.name}`}
            title={wallet.name}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={wallet.icon} alt="" className="assistant-wallet-provider-icon" />
          </button>
        ))}
      </div>
    </div>
  );
}
