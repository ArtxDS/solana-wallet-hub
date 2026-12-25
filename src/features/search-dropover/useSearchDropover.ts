"use client";

import { useConnection } from "@solana/wallet-adapter-react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { PublicKey } from "@solana/web3.js";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { detectDropoverVariant } from "./detection";
import type { DropoverVariant } from "./types";

const TYPE_DELAY_MS = 400;
const SUBMIT_DELAY_MS = 200;

export const OPEN_SEARCH_EVENT = "solana-wallet:open-search";
export const SEARCH_STATE_EVENT = "solana-wallet:search-state";

export function useSearchDropover() {
  const { connection } = useConnection();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const resolveTimerRef = useRef<number | null>(null);
  const panelId = useId();
  const resolveRequestIdRef = useRef(0);

  const [isOpen, setIsOpen] = useState(false);
  const [panelMaxHeight, setPanelMaxHeight] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [variant, setVariant] = useState<DropoverVariant>("overview");
  const [contentReady, setContentReady] = useState(false);
  const readyCalledRef = useRef(false);

  const clearResolveTimer = useCallback(() => {
    if (resolveTimerRef.current !== null) {
      window.clearTimeout(resolveTimerRef.current);
      resolveTimerRef.current = null;
    }
  }, []);

  const resolveQuery = useCallback(
    (nextQuery: string, delay = TYPE_DELAY_MS) => {
      clearResolveTimer();
      const trimmed = nextQuery.trim();

      if (!trimmed) {
        setActiveQuery("");
        setVariant("overview");
        return;
      }

      setActiveQuery(trimmed);
      setContentReady(false);
      readyCalledRef.current = false;
      setVariant("loading");

      const requestId = ++resolveRequestIdRef.current;
      const base58 = /^[1-9A-HJ-NP-Za-km-z]+$/.test(trimmed);

      if (base58 && trimmed.length >= 86 && trimmed.length <= 90) {
        resolveTimerRef.current = window.setTimeout(() => {
          if (requestId !== resolveRequestIdRef.current) return;
          setVariant("transaction");
          resolveTimerRef.current = null;
        }, delay);
        return;
      }

      if (base58 && trimmed.length >= 32 && trimmed.length <= 44) {
        resolveTimerRef.current = window.setTimeout(() => {
          if (requestId !== resolveRequestIdRef.current) return;
          (async () => {
            try {
              const info = await connection.getAccountInfo(
                new PublicKey(trimmed),
                "confirmed",
              );
              if (requestId !== resolveRequestIdRef.current) return;
              if (!info) {
                setVariant("not_found");
                return;
              }
              if (info.executable) {
                setVariant("program");
              } else if (
                info.owner.toBase58() ===
                  "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" ||
                info.owner.toBase58() ===
                  "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"
              ) {
                setVariant("nft");
              } else {
                setVariant("wallet");
              }
            } catch {
              if (requestId !== resolveRequestIdRef.current) return;
              setVariant("not_found");
            }
          })();
          resolveTimerRef.current = null;
        }, Math.max(delay, TYPE_DELAY_MS));
        return;
      }

      resolveTimerRef.current = window.setTimeout(() => {
        if (requestId !== resolveRequestIdRef.current) return;
        setVariant(detectDropoverVariant(trimmed));
        resolveTimerRef.current = null;
      }, delay);
    },
    [clearResolveTimer, connection],
  );

  useBodyScrollLock(isOpen);

  useEffect(() => {
    document.dispatchEvent(
      new CustomEvent(SEARCH_STATE_EVENT, { detail: { open: isOpen } }),
    );
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPanelMaxHeight(null);
      return;
    }
    const update = () => {
      const root = rootRef.current;
      if (!root) return;
      const rect = root.getBoundingClientRect();
      const available = window.innerHeight - rect.bottom - 24;
      setPanelMaxHeight(Math.max(220, available));
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [isOpen]);

  useEffect(() => () => clearResolveTimer(), [clearResolveTimer]);

  const handleReady = useCallback(() => {
    if (readyCalledRef.current) return;
    readyCalledRef.current = true;
    setContentReady(true);
  }, []);

  const handleBack = useCallback(() => {
    clearResolveTimer();
    setQuery("");
    setActiveQuery("");
    setVariant("overview");
    inputRef.current?.focus();
  }, [clearResolveTimer]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsOpen(true);
    resolveQuery(query, SUBMIT_DELAY_MS);
    inputRef.current?.focus();
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextQuery = event.target.value;
    setQuery(nextQuery);
    setIsOpen(true);
    resolveQuery(nextQuery);
  };

  const handleFocus = () => {
    setIsOpen(true);
    if (!query.trim()) {
      setVariant("overview");
      setActiveQuery("");
    }
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (
      event.key === "Backspace" &&
      query.length === 0 &&
      variant !== "overview"
    ) {
      event.preventDefault();
      handleBack();
    }
  };

  useEffect(() => {
    const handleOpenRequest = () => {
      setIsOpen(true);
      window.setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 60);
    };

    document.addEventListener(OPEN_SEARCH_EVENT, handleOpenRequest);
    return () =>
      document.removeEventListener(OPEN_SEARCH_EVENT, handleOpenRequest);
  }, []);

  useEffect(() => {
    const handleShortcut = (event: globalThis.KeyboardEvent) => {
      if (
        !(event.metaKey || event.ctrlKey) ||
        event.key.toLowerCase() !== "k"
      ) {
        return;
      }

      event.preventDefault();
      setIsOpen(true);
      window.requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      });
    };

    document.addEventListener("keydown", handleShortcut);
    return () => document.removeEventListener("keydown", handleShortcut);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;

      if (variant !== "overview") {
        event.preventDefault();
        handleBack();
        return;
      }

      setIsOpen(false);
      inputRef.current?.blur();
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [handleBack, isOpen, variant]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (rootRef.current?.contains(event.target)) return;
      setIsOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown, true);
    return () =>
      document.removeEventListener("pointerdown", handlePointerDown, true);
  }, [isOpen]);

  return {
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
  };
}
