"use client";

import { WalletIdentityAside } from "@/features/wallet/WalletIdentityAside";

export default function PreviewAsidePage() {
  return (
    <WalletIdentityAside
      open
      walletName="Phantom"
      address="7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU"
      balance={12.782}
      balanceLoading={false}
      isDisconnecting={false}
      onSend={() => {}}
      onDisconnect={() => {}}
      onClose={() => {}}
    />
  );
}
