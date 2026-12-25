import Image from "next/image";
import type { HoloItem } from "@/features/dock/holo";

type WalletLike = {
  isConnected: boolean;
  balance: string;
};

export function createHoloItems(
  activeWallet: WalletLike,
  isMainnet: boolean,
  openWalletConnect: () => void,
  openSendModal: () => void,
): HoloItem[] {
  return [
    {
      id: "balance",
      title: "Saldo SOL",
      subtitle: activeWallet.isConnected
        ? activeWallet.balance
        : "Conectar carteira",
      icon: <Image src="/icons/solana/analytics.svg" alt="" width={22} height={22} />,
      onSelect: activeWallet.isConnected ? openSendModal : openWalletConnect,
      mood: "happy",
    },
    {
      id: "send",
      title: "Enviar SOL",
      subtitle: activeWallet.isConnected ? "Transfira para outra carteira" : "Conecte a carteira",
      icon: <Image src="/icons/solana/sol-transfers.svg" alt="" width={22} height={22} />,
      onSelect: activeWallet.isConnected ? openSendModal : openWalletConnect,
      mood: activeWallet.isConnected ? "happy" : "confused",
    },
    {
      id: "faucet",
      title: "Rede & Faucet",
      subtitle: isMainnet ? "Mainnet ativa · dados reais" : "Devnet · SOL de teste disponível",
      icon: <Image src="/icons/solana/transaction-explorer.svg" alt="" width={22} height={22} />,
      onSelect: activeWallet.isConnected ? undefined : openWalletConnect,
      mood: "happy",
    },
  ];
}
