import type { CardId } from "@/features/assistant";
import type { SolanaNetwork } from "@/lib/solana/config";
import { WalletAdapterNetwork } from "@solana/wallet-adapter-base";
import {
  ChartNoAxesColumn,
  CircleDashed,
  Compass,
  Droplets,
  FlaskConical,
  Globe,
  GraduationCap,
  Send,
  Sprout,
  Wallet,
  type LucideIcon,
} from "lucide-react";

// Every answer changes something: the guide, the network or what opens first.
export type OnboardingAnswers = {
  experience: "beginner" | "experienced";
  goal: CardId | "explore";
  // Only beginners are asked. Changes what the guide says about wallets.
  wallet?: "yes" | "no";
  // Only experienced users are asked. Beginners start on the training network.
  network?: SolanaNetwork;
};

type AnswerKey = keyof OnboardingAnswers;

type QuestionFor<Key extends AnswerKey> = {
  key: Key;
  title: string;
  options: {
    value: NonNullable<OnboardingAnswers[Key]>;
    label: string;
    icon: LucideIcon;
  }[];
};

export type OnboardingQuestion = {
  [Key in AnswerKey]-?: QuestionFor<Key>;
}[AnswerKey];

const EXPERIENCE_QUESTION: OnboardingQuestion = {
  key: "experience",
  title: "Qual é a sua experiência com Solana?",
  options: [
    { value: "beginner", label: "Sou iniciante", icon: Sprout },
    {
      value: "experienced",
      label: "Já tenho experiência",
      icon: GraduationCap,
    },
  ],
};

function getBeginnerQuestions({
  wallet,
}: Partial<OnboardingAnswers>): OnboardingQuestion[] {
  return [
    {
      key: "wallet",
      title: "Você já tem uma carteira?",
      options: [
        { value: "yes", label: "Já tenho", icon: Wallet },
        { value: "no", label: "Ainda não", icon: CircleDashed },
      ],
    },
    {
      key: "goal",
      title: "O que você quer aprender primeiro?",
      options: [
        {
          value: "balance",
          label: wallet === "no" ? "Criar uma carteira" : "Conectar a carteira",
          icon: Wallet,
        },
        { value: "faucet", label: "Pegar SOL de teste", icon: Droplets },
        { value: "send", label: "Enviar SOL", icon: Send },
      ],
    },
  ];
}

function getExperiencedQuestions({
  network,
}: Partial<OnboardingAnswers>): OnboardingQuestion[] {
  return [
    {
      key: "network",
      title: "Qual rede você vai usar?",
      options: [
        { value: WalletAdapterNetwork.Mainnet, label: "Mainnet", icon: Globe },
        {
          value: WalletAdapterNetwork.Devnet,
          label: "Devnet",
          icon: FlaskConical,
        },
      ],
    },
    {
      key: "goal",
      title: "O que você quer fazer primeiro?",
      options: [
        // Test SOL only exists on Devnet.
        network === WalletAdapterNetwork.Devnet
          ? { value: "faucet", label: "Pegar SOL de teste", icon: Droplets }
          : { value: "balance", label: "Ver meu saldo", icon: ChartNoAxesColumn },
        { value: "send", label: "Enviar SOL", icon: Send },
        { value: "explore", label: "Só explorar", icon: Compass },
      ],
    },
  ];
}

// Both paths have the same length, so the progress never jumps.
export function getOnboardingQuestions(
  answers: Partial<OnboardingAnswers>,
): OnboardingQuestion[] {
  return [
    EXPERIENCE_QUESTION,
    ...(answers.experience === "beginner"
      ? getBeginnerQuestions(answers)
      : getExperiencedQuestions(answers)),
  ];
}
