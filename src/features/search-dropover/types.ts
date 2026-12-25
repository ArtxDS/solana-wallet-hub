export type DropoverVariant =
  | "overview"
  | "wallet"
  | "transaction"
  | "program"
  | "nft"
  | "loading"
  | "not_found";

export type DetectedDropoverVariant = Exclude<DropoverVariant, "loading">;

export type DropoverVariantProps = {
  query: string;
  onBack: () => void;
  onReady?: () => void;
};

export type SearchCommandDropoverProps = {
  className?: string;
  placeholder?: string;
  inputAriaLabel?: string;
  displayVariant?: "default" | "header";
};
