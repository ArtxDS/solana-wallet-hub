"use client";

import { SOLPriceBadge } from "@/components/layout/SOLPriceBadge";
import { GuideButton } from "@/features/onboarding";
import { SearchCommandDropover } from "@/features/search-dropover";
import { WalletMenuDropover } from "@/features/wallet/WalletMenuDropover";
import { useEffect, useState } from "react";

export function Header({
  disableShadow = false,
}: { disableShadow?: boolean } = {}) {
  const [isScrolled, setIsScrolled] = useState(false);

  let headerStateClassName = "border-transparent bg-transparent";
  if (disableShadow) {
    headerStateClassName = "border-transparent bg-transparent shadow-none";
  } else if (isScrolled) {
    headerStateClassName =
      "border-header-border bg-header shadow-[var(--header-shadow)] [backdrop-filter:var(--header-backdrop)]";
  }

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 12);

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      data-scrolled={isScrolled}
      className={`app-header fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color,box-shadow,backdrop-filter] duration-300 ${headerStateClassName}`}
    >
      <div className="mx-auto flex h-16 w-full max-w-310 items-center justify-between px-4 min-[640px]:h-19 min-[640px]:px-5 lg:px-8">
        <div className="flex items-center gap-2.5 min-[640px]:gap-3">
          <SOLPriceBadge />
          <GuideButton />
        </div>

        <div className="flex shrink-0 items-center gap-2 min-[640px]:gap-3 justify-end min-[640px]:min-w-[380px]">
          <SearchCommandDropover
            placeholder="Buscar..."
            inputAriaLabel="Buscar transações, assinaturas ou endereços"
            displayVariant="header"
            className="header-search"
          />
          <WalletMenuDropover />
        </div>
      </div>
    </header>
  );
}
