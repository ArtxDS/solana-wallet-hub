import type { CardId } from "./types";

type InitialMessageMode = "balance" | "send" | "network";

export function buildInitialMessages({
  mode,
  isMainnet,
  address,
  activeCardId,
}: {
  mode: InitialMessageMode;
  isMainnet: boolean;
  address: string | null | undefined;
  activeCardId: CardId;
}) {
    const faucetAmount = Number(process.env.NEXT_PUBLIC_FAUCET_AMOUNT_SOL ?? "0.08");

    if (mode === "network") {
      if (!isMainnet) {
        return [
          {
            id: `init-network-${activeCardId}`,
            role: "assistant" as const,
            status: "complete" as const,
            createdAt: new Date().toISOString(),
            parts: [
              {
                type: "text" as const,
                id: "init-network-txt",
                text: `Você está conectado à rede Solana Devnet. Quer solicitar ${faucetAmount} SOL de teste para a sua carteira?`,
                format: "markdown" as const,
              },
              {
                type: "buttons" as const,
                id: "init-network-btns",
                buttons: [
                  {
                    id: "airdrop-btn",
                    label: `⚡ Solicitar Airdrop (${faucetAmount} SOL)`,
                    action: "airdrop",
                  },
                ],
              },
            ],
          },
        ];
      } else {
        return [
          {
            id: `init-network-mainnet-${activeCardId}`,
            role: "assistant" as const,
            status: "complete" as const,
            createdAt: new Date().toISOString(),
            parts: [
              {
                type: "text" as const,
                id: "init-network-mainnet-txt",
                text: "Você está conectado à rede Solana Mainnet. Esta rede opera com fundos e dados reais. O faucet de testes está desativado na Mainnet. Como posso ajudar com sua carteira?",
                format: "markdown" as const,
              },
            ],
          },
        ];
      }
    }

    if (mode === "balance") {
      if (address) {
        return [
          {
            id: `init-balance-${activeCardId}`,
            role: "assistant" as const,
            status: "complete" as const,
            createdAt: new Date().toISOString(),
            parts: [
              {
                type: "text" as const,
                id: "init-balance-txt",
                text: `Aqui está o resumo dos seus ativos na carteira conectada na rede ${isMainnet ? "Mainnet" : "Devnet"}. O que você gostaria de explorar hoje?`,
                format: "markdown" as const,
              },
            ],
          },
        ];
      } else {
        return [
          {
            id: `init-balance-disc-${activeCardId}`,
            role: "assistant" as const,
            status: "complete" as const,
            createdAt: new Date().toISOString(),
            parts: [
              {
                type: "text" as const,
                id: "init-balance-disc-txt",
                text: "Olá! Conecte sua carteira para ver seus ativos e interagir na rede Solana.",
                format: "markdown" as const,
              },
            ],
          },
        ];
      }
    }

    if (mode === "send") {
      return [
        {
          id: `init-send-${activeCardId}`,
          role: "assistant" as const,
          status: "complete" as const,
          createdAt: new Date().toISOString(),
          parts: [
            {
              type: "text" as const,
              id: "init-send-txt",
              text: address
                ? "Pronto para ajudar com sua transferência! Para qual endereço e quanto SOL você gostaria de enviar?"
                : "E aí! Pra enviar SOL, primeiro preciso que você se conecte a uma carteira 🙂",
              format: "markdown" as const,
            },
          ],
        },
      ];
    }

    return [];
}
