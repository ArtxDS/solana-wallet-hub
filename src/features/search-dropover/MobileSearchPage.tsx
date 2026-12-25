"use client";

import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { DropoverVariantContent } from "./SearchCommandDropover";
import { useSearchDropover } from "./useSearchDropover";

const MOBILE_QUERY = "(max-width: 639px)";

export function MobileSearchPage() {
  const router = useRouter();
  const [isMobile, setIsMobile] = useState<boolean | null>(null);

  const {
    inputRef,
    query,
    variant,
    handleSubmit,
    handleChange,
    handleFocus,
    handleInputKeyDown,
    handleBack,
  } = useSearchDropover();

  useEffect(() => {
    const mql = window.matchMedia(MOBILE_QUERY);
    const update = () => setIsMobile(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (isMobile === false) {
      router.replace("/");
    }
  }, [isMobile, router]);

  useEffect(() => {
    if (isMobile === null) return;
    const id = window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 60);
    return () => window.clearTimeout(id);
  }, [isMobile, inputRef]);

  if (isMobile === null || isMobile === false) {
    return null;
  }

  const isLoading = variant === "loading";

  let statusLabel = "";
  if (variant === "loading") {
    statusLabel = "Consultando dados na rede";
  } else if (variant === "not_found") {
    statusLabel = "Nenhum resultado encontrado";
  }

  return (
    <div className="search-page w-full flex flex-col pt-3">
      <header className="search-page-header flex shrink-0 items-center px-3 border-b border-white/5 bg-transparent z-20">
        <form
          className="search-page-form flex h-11 flex-1 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-2 pl-3 focus-within:border-positive/40 backdrop-blur-md"
          role="search"
          onSubmit={handleSubmit}
        >
          <Search size={20} className="shrink-0 text-muted" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={handleChange}
            onFocus={handleFocus}
            onKeyDown={handleInputKeyDown}
            aria-label="Buscar transações, assinaturas ou endereços"
            placeholder="Endereço, transação ou token…"
            className="bg-transparent border-none outline-none text-sm text-white placeholder:text-[#94a3b8] w-full min-w-0"
          />
        </form>
      </header>

      <div
        className="flex-1 min-h-0 overflow-y-auto w-full px-3 pb-[calc(5.75rem+env(safe-area-inset-bottom))]"
      >
        {statusLabel ? (
          <div
            className="flex items-center justify-center gap-2 px-3 py-4 text-xs font-medium text-[#94a3b8] animate-pulse"
            role="status"
            aria-live="polite"
          >
            {isLoading && (
              <span
                className="flex h-2 w-2 rounded-full bg-positive animate-ping"
                aria-hidden="true"
              />
            )}
            {statusLabel}
          </div>
        ) : null}
        <div className="w-full min-h-0">
          <DropoverVariantContent
            variant={variant}
            query={query}
            onBack={handleBack}
          />
        </div>
      </div>
    </div>
  );
}
