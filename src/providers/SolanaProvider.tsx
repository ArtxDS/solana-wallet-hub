"use client";

import {
  DEFAULT_SOLANA_NETWORK,
  getSolanaRpcUrl,
  isSolanaNetwork,
  NETWORK_LABELS,
  NETWORK_STORAGE_KEY,
  type SolanaNetwork,
} from "@/lib/solana/config";
import {
  ConnectionProvider,
  WalletProvider,
} from "@solana/wallet-adapter-react";
import type { WalletAdapter } from "@solana/wallet-adapter-base";
import { useToast } from "@artxds/widget-kit";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

type SolanaNetworkContextValue = {
  network: SolanaNetwork;
  networkLabel: string;
  isMainnet: boolean;
  setNetwork: (network: SolanaNetwork) => void;
};

const SolanaNetworkContext = createContext<SolanaNetworkContextValue | null>(
  null,
);

const WALLET_ADAPTERS: WalletAdapter[] = [];

export function useSolanaNetwork() {
  const context = useContext(SolanaNetworkContext);

  if (!context) {
    throw new Error("useSolanaNetwork must be used inside SolanaProvider");
  }

  return context;
}

export function SolanaProvider({ children }: { children: React.ReactNode }) {
  const { showToast } = useToast();
  const [network, setNetworkState] = useState<SolanaNetwork>(
    DEFAULT_SOLANA_NETWORK,
  );

  useEffect(() => {
    const storedNetwork = window.localStorage.getItem(NETWORK_STORAGE_KEY);

    if (isSolanaNetwork(storedNetwork)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setNetworkState(storedNetwork);
    }
  }, []);

  const setNetwork = useCallback(
    (nextNetwork: SolanaNetwork) => {
      if (nextNetwork === network) return;

      setNetworkState(nextNetwork);
      window.localStorage.setItem(NETWORK_STORAGE_KEY, nextNetwork);
      showToast({
        variant: "success",
        title: "Rede alterada",
        description: `Agora usando a rede ${NETWORK_LABELS[nextNetwork]}. Os dados serão recarregados.`,
      });
    },
    [network, showToast],
  );

  const networkContextValue = useMemo(
    () => ({
      network,
      networkLabel: NETWORK_LABELS[network],
      isMainnet: network === "mainnet-beta",
      setNetwork,
    }),
    [network, setNetwork],
  );
  const endpoint = useMemo(() => getSolanaRpcUrl(network), [network]);

  return (
    <SolanaNetworkContext.Provider value={networkContextValue}>
      <ConnectionProvider endpoint={endpoint}>
        <WalletProvider wallets={WALLET_ADAPTERS} autoConnect>
          {children}
        </WalletProvider>
      </ConnectionProvider>
    </SolanaNetworkContext.Provider>
  );
}
