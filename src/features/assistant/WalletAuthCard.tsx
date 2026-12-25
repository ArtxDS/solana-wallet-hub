"use client";

import { useAssistant } from "@artxds/widget-kit/assistant";
import type { ChatMessage } from "@artxds/widget-kit/assistant/core";
import { useState } from "react";
import { useAssistantWalletAuthContext } from "./AssistantWalletAuthContext";
import { buildAssistantContext } from "./lib/assistantContext";

export type WalletAuthCardProps = {
  tool?: string;
  network?: string;
};

function lastUserText(messages: readonly ChatMessage[]): string | null {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message.role !== "user") continue;
    const text = message.parts.find((part) => part.type === "text");
    if (text && text.type === "text") return text.text;
  }
  return null;
}

export function WalletAuthCardRenderer(
  props: Record<string, unknown> | undefined,
) {
  const tool = typeof props?.tool === "string" ? props.tool : undefined;
  const network =
    typeof props?.network === "string" ? props.network : undefined;

  return <WalletAuthCard tool={tool} network={network} />;
}

export function WalletAuthCard({
  tool,
  network: requestedNetwork,
}: WalletAuthCardProps = {}) {
  const { messages, send, setContext } = useAssistant();
  const { auth, signNow, address, network, mode, isMainnet } =
    useAssistantWalletAuthContext();
  const [isSigning, setIsSigning] = useState(false);

  const handleAuthorize = async () => {
    if (isSigning) return;

    setIsSigning(true);
    try {
      const payload = await signNow({ force: true });
      if (!payload) return;

      setContext(
        buildAssistantContext(address, network, mode, isMainnet, payload),
      );

      const text = lastUserText(messages);
      if (text) await send(text).catch(() => undefined);
    } finally {
      setIsSigning(false);
    }
  };

  const networkLabel =
    (requestedNetwork ?? network) === "mainnet-beta" ? "Mainnet" : "Devnet";
  const actionLabel =
    tool === "request_devnet_faucet"
      ? "a solicitação de SOL de teste"
      : "a transferência";

  let authButtonLabel = "Assinar mensagem";
  if (isSigning) {
    authButtonLabel = "Assinando…";
  } else if (auth) {
    authButtonLabel = "Assinar novamente";
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm text-white">
      <p className="mb-2 font-semibold">
        {auth ? "Carteira autorizada" : "Autorização da carteira"}
      </p>
      <p className="mb-3 text-white/60">
        {auth
          ? `Se a operação ainda falhar, assine novamente para renovar a autorização na rede ${networkLabel}.`
          : `Assine a mensagem para autorizar ${actionLabel} na rede ${networkLabel}.`}
      </p>
      <button
        type="button"
        className="rounded-full border border-white/15 bg-white/[0.08] px-4 py-2 text-sm font-medium text-white transition hover:bg-white/[0.14] disabled:opacity-60"
        onClick={() => void handleAuthorize()}
        disabled={isSigning}
      >
        {authButtonLabel}
      </button>
    </div>
  );
}
