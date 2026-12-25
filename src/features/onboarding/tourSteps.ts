export type TourStep = {
  target: string;
  title: string;
  text?: string;
  // For areas that show several values, each one explained on its own.
  terms?: { name: string; text: string }[];
  // Replaces the text above when the real network is in use.
  mainnetText?: string;
  // Replaces it for who said they do not have a wallet yet.
  noWalletText?: string;
};

// A step is skipped when its target is not on screen, such as the footer on a
// phone or the wallet button before a wallet is connected.
const TOUR_STEPS: TourStep[] = [
  {
    target: '[data-tour="assistant"]',
    title: "Seu assistente",
    text: "Ele responde em português e acompanha você pelo site. Clique nos cartões em volta para começar uma conversa.",
  },
  {
    target: '[data-tour="balance"]',
    title: "Sua carteira e seu saldo",
    text: "A carteira é um aplicativo, como a Phantom, que guarda suas moedas. Conecte a sua aqui para ver o saldo. Nunca passe sua frase secreta a ninguém: nem este site nem o assistente precisam dela.",
    noWalletText:
      "A carteira é um aplicativo que guarda suas moedas. A Phantom é uma das mais usadas: instale, crie a sua e volte aqui para conectar. Anote a frase secreta em papel e nunca passe a ninguém, nem a este site.",
  },
  {
    target: '[data-tour="faucet"]',
    title: "SOL de teste grátis",
    text: "Devnet é a rede de treino: o SOL dela não vale dinheiro. Peça um pouco aqui para praticar sem risco.",
    mainnetText:
      "Você está na rede real, a Mainnet. O SOL de teste só existe na Devnet, a rede de treino, onde nada vale dinheiro.",
  },
  {
    target: '[data-tour="send"]',
    title: "Enviar SOL",
    text: "Cole o endereço de quem vai receber e o valor. Você confere tudo antes de assinar, porque um envio não pode ser desfeito.",
  },
  {
    target: '[data-tour="search"]',
    title: "Busca",
    text: "Cole um endereço ou uma transação para ver os detalhes. Na Solana esses registros são públicos.",
  },
  {
    target: '[data-tour="price"]',
    title: "Preço do SOL",
    text: "Quanto vale 1 SOL em dólar agora e quanto mudou nas últimas 24 horas.",
  },
  {
    target: '[data-tour="wallet"]',
    title: "Carteira conectada",
    text: "Abra para ver seu endereço, mostrar o QR code de recebimento, enviar SOL ou desconectar.",
  },
  {
    target: '[data-tour="network"]',
    title: "Rede em uso",
    text: "Confira antes de enviar: Devnet é treino, Mainnet usa dinheiro real. Clique para trocar.",
  },
  {
    target: '[data-tour="metrics"]',
    title: "Números da rede",
    terms: [
      { name: "TPS", text: "Transações que a rede processa por segundo." },
      { name: "Min Fee", text: "A menor taxa: bem menos de um centavo." },
      { name: "Block time", text: "Tempo para a rede fechar cada bloco." },
    ],
  },
  {
    target: '[data-tour="nav"]',
    title: "Menu",
    text: "Daqui você volta ao início, fala com o assistente e faz buscas.",
  },
];

export function isOnScreen(element: Element): boolean {
  const { width, height } = element.getBoundingClientRect();
  return width > 0 && height > 0;
}

// Next keeps pages already visited in the document, hidden, so the first match
// is not always the one on screen.
export function findTourTarget(target: string): Element | null {
  return (
    Array.from(document.querySelectorAll(target)).find(isOnScreen) ?? null
  );
}

export function getVisibleTourSteps(): TourStep[] {
  return TOUR_STEPS.filter(({ target }) => findTourTarget(target));
}
