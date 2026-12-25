export type AssistantMode = "balance" | "send" | "network" | null;
export type CardId = "balance" | "send" | "faucet";
export const CARD_MODE_MAP: Record<CardId, AssistantMode> = {
  balance: "balance",
  send: "send",
  faucet: "network",
};

export const CARD_SIDE_MAP: Record<CardId, "left" | "right"> = {
  balance: "right",
  send: "right",
  faucet: "left",
};

export const MODE_TITLE: Record<NonNullable<AssistantMode>, string> = {
  balance: "Visão Geral da Carteira",
  send: "Assistente de Envio",
  network: "Assistente de Rede",
};

export const MODE_SUGGESTIONS: Record<NonNullable<AssistantMode>, string[]> = {
  balance: [
    "Ver últimas transações",
    "Explicar minha última transação",
    "Qual é meu saldo?",
  ],
  send: [
    "Enviar 0.1 SOL",
    "Qual é a taxa de envio?",
    "Como funciona uma transferência?",
  ],
  network: [
    "Qual é a latência da rede?",
    "Solicitar SOL de teste",
    "O que é Devnet?",
  ],
};
