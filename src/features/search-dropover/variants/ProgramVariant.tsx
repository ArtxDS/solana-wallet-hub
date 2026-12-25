"use client";

import { useConnection } from "@solana/wallet-adapter-react";
import { useSolanaNetwork } from "@/providers/SolanaProvider";
import { PublicKey } from "@solana/web3.js";
import { shortenAddress } from "@/lib/solana/format";
import { Badge } from "@artxds/widget-kit";
import { Boxes, Cpu } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import {
  AddressDisplay,
  DropoverSection,
  EmptyHint,
  InfoRow,
  InspectorHeader,
  NetworkBadge,
  SkeletonBlock,
  VariantIcon,
} from "../components/DropoverUI";
import type { DropoverVariantProps } from "../types";
import { getKnownProgramName } from "../detection";

type ProgramData = {
  name: string | null;
  executable: boolean;
  dataLength: number;
  upgradeAuthority: string | null;
  immutable: boolean;
};

function parseUpgradeAuthority(data: Uint8Array): {
  upgradeAuthority: string | null;
  immutable: boolean;
} {
  if (data.length < 36) return { upgradeAuthority: null, immutable: true };
  if (data[0] !== 2) return { upgradeAuthority: null, immutable: true };
  const authorityBytes = data.slice(4, 36);
  if (authorityBytes.every((byte) => byte === 0)) {
    return { upgradeAuthority: null, immutable: true };
  }
  try {
    return { upgradeAuthority: new PublicKey(authorityBytes).toBase58(), immutable: false };
  } catch {
    return { upgradeAuthority: null, immutable: true };
  }
}

export function ProgramVariant({ query, onBack, onReady }: DropoverVariantProps) {
  const { connection } = useConnection();
  const { network } = useSolanaNetwork();
  const address = query.trim();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["program-inspector", network, address],
    queryFn: async (): Promise<ProgramData | null> => {
      const pubkey = new PublicKey(address);
      const info = await connection.getAccountInfo(pubkey, "confirmed");
      if (!info) return null;
      if (!info.executable) return null;

      const known = getKnownProgramName(address);
      let upgradeAuthority: string | null = null;
      let immutable = true;

      if (info.data.length >= 36) {
        try {
          const dataAccount = new PublicKey(info.data.slice(4, 36));
          const dataInfo = await connection.getAccountInfo(dataAccount, "confirmed");
          if (dataInfo) {
            const parsed = parseUpgradeAuthority(new Uint8Array(dataInfo.data));
            upgradeAuthority = parsed.upgradeAuthority;
            immutable = parsed.immutable;
          }
        } catch {}
      }

      return {
        name: known,
        executable: info.executable,
        dataLength: info.data.length,
        upgradeAuthority,
        immutable,
      };
    },
    enabled: !!address,
    staleTime: 60_000,
    retry: 1,
  });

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
        {[0, 1, 2].map((row) => (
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
      <EmptyHint icon={Boxes}>
        Não foi possível consultar este programa.
      </EmptyHint>
    );
  } else if (!data) {
    fallback = (
      <EmptyHint icon={Boxes}>
        Conta não encontrada ou não é um programa executável.
      </EmptyHint>
    );
  }

  let upgradeAuthorityLabel = "—";
  if (data?.immutable) {
    upgradeAuthorityLabel = "Imutável (None)";
  } else if (data?.upgradeAuthority) {
    upgradeAuthorityLabel = shortenAddress(data.upgradeAuthority, 6);
  }

  return (
    <div className="sd-variant">
      <InspectorHeader
        onBack={onBack}
        typeLabel="Programa"
        badges={
          <>
            <Badge tone="green" dot>
              Executável
            </Badge>
            <NetworkBadge />
          </>
        }
      />

      {fallback ?? (data && (
        <>
          <div className="sd-identity">
            <VariantIcon icon={Boxes} />
            <div className="sd-identity-copy">
              <span className="sd-label">Program ID</span>
              <h2 className="sd-identity-title">
                {data.name ?? "Programa Solana"}
              </h2>
              <AddressDisplay address={address} />
            </div>
          </div>

          <DropoverSection title="Metadados do contrato">
            <div className="sd-info-list">
              <InfoRow
                label="Upgrade authority"
                value={upgradeAuthorityLabel}
                mono
              />
              <InfoRow
                label="Tamanho dos dados"
                value={`${(data.dataLength / 1024).toFixed(1)} KB`}
              />
              <InfoRow label="Executável" value="Sim" />
            </div>
          </DropoverSection>

          <div className="sd-inline-note">
            <Cpu size={15} aria-hidden="true" />
            <span>
              Slot de implantação e métricas de execução não estão disponíveis
              nesta fonte.
            </span>
          </div>
        </>
      ))}
    </div>
  );
}
