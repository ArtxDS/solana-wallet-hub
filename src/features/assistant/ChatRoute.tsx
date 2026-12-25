"use client";

import { WalletHub } from "@/features/wallet/WalletHub";
import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { MobileChatPage } from "./MobileChatPage";

const MOBILE_QUERY = "(max-width: 639px)";


function ChatRouteContent() {
  const [isMobile, setIsMobile] = useState<boolean | null>(null);
  const searchParams = useSearchParams();
  const card = searchParams.get("card") as "balance" | "send" | "faucet" | null;

  useEffect(() => {
    const mql = window.matchMedia(MOBILE_QUERY);
    const update = () => setIsMobile(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, []);

  if (isMobile === null) return null;

  return isMobile ? <MobileChatPage initialCard={card ?? "balance"} /> : <WalletHub />;
}

export function ChatRoute() {
  return (
    <Suspense fallback={null}>
      <ChatRouteContent />
    </Suspense>
  );
}
