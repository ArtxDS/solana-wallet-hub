"use client";

import { cn } from "@/utils/cn";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Maximize, Minimize, Search } from "lucide-react";
import type { DropoverVariant, SearchCommandDropoverProps } from "./types";
import { useSearchDropover } from "./useSearchDropover";
import { LoadingVariant } from "./variants/LoadingVariant";
import { NftVariant } from "./variants/NftVariant";
import { NotFoundVariant } from "./variants/NotFoundVariant";
import { OverviewVariant } from "./variants/OverviewVariant";
import { ProgramVariant } from "./variants/ProgramVariant";
import { TransactionVariant } from "./variants/TransactionVariant";
import { useState } from "react";
import { WalletVariant } from "./variants/WalletVariant";

export function DropoverVariantContent({
  variant,
  query,
  onBack,
  onReady,
}: {
  variant: DropoverVariant;
  query: string;
  onBack: () => void;
  onReady?: () => void;
}) {
  switch (variant) {
    case "wallet":
      return <WalletVariant query={query} onBack={onBack} onReady={onReady} />;
    case "transaction":
      return <TransactionVariant query={query} onBack={onBack} onReady={onReady} />;
    case "program":
      return <ProgramVariant query={query} onBack={onBack} onReady={onReady} />;
    case "nft":
      return <NftVariant query={query} onBack={onBack} onReady={onReady} />;
    case "loading":
      return <LoadingVariant onBack={onBack} />;
    case "not_found":
      return <NotFoundVariant query={query} onBack={onBack} />;
    default:
      return <OverviewVariant />;
  }
}

export function SearchCommandDropover({
  className,
  placeholder = "Buscar transações, assinaturas ou endereços...",
  inputAriaLabel = "Buscar transações, assinaturas ou endereços",
  displayVariant = "default",
}: SearchCommandDropoverProps) {
  const {
    rootRef,
    inputRef,
    panelId,
    isOpen,
    setIsOpen,
    panelMaxHeight,
    query,
    activeQuery,
    variant,
    contentReady,
    handleReady,
    handleBack,
    handleSubmit,
    handleChange,
    handleFocus,
    handleInputKeyDown,
  } = useSearchDropover();

  const isHeader = displayVariant === "header";
  const [isExpanded, setIsExpanded] = useState(false);

  const finalVariant =
    variant === "wallet" ||
    variant === "transaction" ||
    variant === "program" ||
    variant === "nft";

  const baseFormClassName = isHeader
    ? "overview-search flex min-h-[44px] items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-3 py-1 shadow-sm backdrop-blur transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] focus-within:border-white/20"
    : "overview-search flex min-h-[60px] items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-1.5 pl-4 shadow-sm backdrop-blur transition-colors focus-within:border-[color:var(--sd-accent)]";

  const formClassName = isHeader
    ? cn(
        baseFormClassName,
        "min-w-[380px] max-w-[580px]",
        isExpanded ? "w-[580px]" : "w-[380px]"
      )
    : baseFormClassName;

  const inputClassName = isHeader
    ? "overview-search-input h-9 min-w-0 flex-1 bg-[var(--sd-mono-bg)] text-sm text-white outline-none placeholder:text-[var(--sd-body)]"
    : "overview-search-input h-11 min-w-0 flex-1 bg-[var(--sd-mono-bg)] text-sm text-white outline-none placeholder:text-[var(--sd-body)]";

  const searchIconSize = isHeader ? 18 : 20;
  const submitButtonSize = isHeader ? 40 : 48;
  const arrowIconSize = isHeader ? 18 : 21;
  const expandIconSize = isHeader ? 16 : 18;

  let statusLabel = "";
  if (variant === "loading") {
    statusLabel = "Consultando dados na rede";
  } else if (variant === "not_found") {
    statusLabel = "Nenhum resultado encontrado";
  }

  return (
    <div
      ref={rootRef}
      className={cn(
        "search-dropover max-[639px]:hidden",
        isOpen &&
          "search-dropover--open max-[639px]:!fixed max-[639px]:inset-x-3 max-[639px]:top-[4.5rem] max-[639px]:z-[75] max-[639px]:!block",
        className,
      )}
    >
      <form
        className={formClassName}
        role="search"
        onSubmit={handleSubmit}
      >
        <Search
          size={searchIconSize}
          className="shrink-0 text-muted"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={handleChange}
          onFocus={handleFocus}
          onKeyDown={handleInputKeyDown}
          role="combobox"
          aria-label={inputAriaLabel}
          aria-expanded={isOpen}
          aria-controls={panelId}
          aria-haspopup="dialog"
          aria-autocomplete="none"
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          className={inputClassName}
        />
        <kbd className="sd-search-shortcut" aria-hidden="true">
          ⌘K
        </kbd>
        {isHeader && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsExpanded((prev) => !prev);
            }}
            aria-label={isExpanded ? "Reduzir campo de busca" : "Expandir campo de busca"}
            className="sd-expand-toggle flex shrink-0 items-center justify-center w-8 h-8 rounded-xl text-muted transition-colors hover:text-foreground hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/20"
            aria-expanded={isExpanded}
          >
            {isExpanded ? (
              <Minimize size={expandIconSize} aria-hidden="true" />
            ) : (
              <Maximize size={expandIconSize} aria-hidden="true" />
            )}
          </button>
        )}
        <button
          type="submit"
          aria-label="Inspecionar busca"
          className={`flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-[var(--sd-accent)] to-[#00d4ba] text-white shadow-[0_0_22px_rgba(20,241,149,0.2)] transition-[filter,transform] hover:brightness-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${isHeader ? `h-[${submitButtonSize}px] w-[${submitButtonSize}px]` : "h-12 w-12"}`}
        >
          <ArrowRight size={arrowIconSize} aria-hidden="true" />
        </button>
      </form>

      <AnimatePresence>
        {isOpen ? (
          <>
            <motion.div
              className="search-dropover-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => {
                setIsOpen(false);
                inputRef.current?.blur();
              }}
              aria-hidden="true"
            />
<motion.div
              id={panelId}
              role="dialog"
              aria-label="Inspetor de busca"
              className="search-dropover-panel"
              style={panelMaxHeight ? { maxHeight: panelMaxHeight } : undefined}
              layout
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
            <span
              className="sr-only"
              role="status"
              aria-live="polite"
            >
              {statusLabel}
            </span>

            <div className="search-dropover-scroll">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={variant}
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                >
                  {finalVariant && !contentReady ? (
                    <LoadingVariant onBack={handleBack} />
                  ) : null}
                  <div
                    style={
                      finalVariant && !contentReady
                        ? { display: "none" }
                        : undefined
                    }
                  >
                    <DropoverVariantContent
                      variant={variant}
                      query={activeQuery}
                      onBack={handleBack}
                      onReady={handleReady}
                    />
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            <footer className="search-dropover-footer" aria-hidden="true">
              <span>
                <kbd>⌘K</kbd> Buscar
              </span>
              <span>
                <kbd>↑</kbd>
                <kbd>↓</kbd> Navegar
              </span>
              <span>
                <kbd>↵</kbd> Selecionar
              </span>
              <span>
                <kbd>esc</kbd> {variant === "overview" ? "Fechar" : "Voltar"}
              </span>
            </footer>
          </motion.div>
          </>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
