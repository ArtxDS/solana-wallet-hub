"use client";

import {
  HoloDock,
  type HoloDockHandle,
  type HoloDockProps,
  type HoloItem,
} from "@/features/dock/holo";
import { type MascotMood } from "@/features/mascot";
import { MessageCircle } from "lucide-react";
import { AssistantScenePanel } from "./AssistantScenePanel";
import {
  ASSISTANT_STATE_EVENT,
  useAssistantLauncher,
} from "./lib/assistantLauncher";
import { useAssistantSceneStage } from "./lib/useAssistantSceneStage";
import { type CardId } from "./lib/types";
import type { AssistantActionEvent, AssistantDisplayState } from "@artxds/widget-kit/assistant";
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";

export type AssistantSceneProps = {
  items: HoloItem[];
  children: React.ReactNode;
  ariaLabel: string;
  className?: string;
  onHoverChange?: HoloDockProps["onHoverChange"];
  address: string | null | undefined;
  network: string;
  isMainnet: boolean;
  onAirdropAction?: (address?: string) => void | Promise<void>;
  onTransferConfirm?: (payload: { to: string; amountSol: number }) => void;
  transferNotifierRef?: React.RefObject<((message: string) => void) | null>;
  setMood?: (mood: MascotMood | null) => void;
  lookAt?: (el: HTMLElement | null) => void;
  onAssistantAction?: () => void;
};

export interface AssistantSceneHandle {
  replayEntrance(): void;
}

const ASSISTANT_CARD_IDS: CardId[] = ["balance", "send", "faucet"];

export const AssistantScene = forwardRef<AssistantSceneHandle, AssistantSceneProps>(
  function AssistantScene(
    {
      items,
      children,
      ariaLabel,
      className = "",
      onHoverChange,
      address,
      network,
      isMainnet,
      onAirdropAction,
      onTransferConfirm,
      transferNotifierRef,
      setMood,
      lookAt,
      onAssistantAction,
    },
    ref,
  ) {
    const holoDockRef = useRef<HoloDockHandle>(null);
    const [activeCardId, setActiveCardId] = useState<CardId | null>(null);
    const [isPanelClosing, setIsPanelClosing] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const router = useRouter();
    const stageRef = useRef<HTMLDivElement>(null);
    const panelRef = useRef<HTMLDivElement | null>(null);
    const closeTimerRef = useRef<number | null>(null);

    useEffect(() => {
      const mql = window.matchMedia("(max-width: 639px)");
      const update = () => setIsMobile(mql.matches);
      update();
      mql.addEventListener("change", update);
      return () => mql.removeEventListener("change", update);
    }, []);

    const { panelPosition } = useAssistantSceneStage({
      stageRef,
      panelRef,
      activeCardId,
      items,
      lookAt,
    });

    const { request: assistantRequest, consumeRequest } = useAssistantLauncher();

    const closePanel = useCallback(() => {
      if (!activeCardId || closeTimerRef.current !== null) return;
      setIsPanelClosing(true);
      setMood?.(null);
      closeTimerRef.current = window.setTimeout(() => {
        setActiveCardId(null);
        setIsPanelClosing(false);
        closeTimerRef.current = null;
      }, 260);
    }, [activeCardId, setMood]);

    useEffect(
      () => () => {
        if (closeTimerRef.current !== null) {
          window.clearTimeout(closeTimerRef.current);
        }
      },
      [],
    );

    useEffect(() => {
      document.dispatchEvent(
        new CustomEvent(ASSISTANT_STATE_EVENT, {
          detail: { open: activeCardId !== null && !isPanelClosing },
        }),
      );
    }, [activeCardId, isPanelClosing]);

    useEffect(() => {
      if (!assistantRequest) return;

      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }

      setActiveCardId(assistantRequest.card);
      setIsPanelClosing(false);
      setMood?.("happy");
      consumeRequest(assistantRequest.id);
    }, [assistantRequest, consumeRequest, setMood]);

    useImperativeHandle(ref, () => ({
      replayEntrance() {
        holoDockRef.current?.replayEntrance();
      },
    }));

    useEffect(() => {
      if (!activeCardId) return;
      const handler = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          e.preventDefault();
          closePanel();
        }
      };
      window.addEventListener("keydown", handler);
      return () => window.removeEventListener("keydown", handler);
    }, [activeCardId, closePanel]);

    const handleHoverChange = useCallback(
      (info: { id: string; element: HTMLElement; mood: string } | null) => {
        if (activeCardId) return;
        if (onHoverChange) onHoverChange(info);
      },
      [activeCardId, onHoverChange],
    );

    const assistantItems: HoloItem[] = items.map((item) => {
      const isCardId = (id: string): id is CardId =>
        ASSISTANT_CARD_IDS.includes(id as CardId);
      const originalAction = item.onSelect;

      return {
        ...item,
        onSelect: () => {
          if (!isCardId(item.id)) {
            originalAction?.();
            return;
          }
          if (isMobile) {
            router.push(`/chat?card=${item.id}`);
            return;
          }
          if (activeCardId === item.id) {
            closePanel();
          } else {
            if (closeTimerRef.current !== null) {
              window.clearTimeout(closeTimerRef.current);
              closeTimerRef.current = null;
              setIsPanelClosing(false);
            }
            setActiveCardId(item.id);
            setMood?.("happy");
          }
        },
        onArrowClick: originalAction,
        activeOffset: item.id === "send" ? "left-above-mascot" : undefined,
        offsetY: item.id === "send" ? -48 : undefined,
      } as HoloItem;
    });

    const handleAction = useCallback(
      (event: AssistantActionEvent) => {
        const action = event.action ?? event.button?.action;
        const payload = event.payload as {
          to?: string;
          amountSol?: number;
          address?: string;
        } | undefined;
        if (action === "airdrop" || action === "request_faucet") {
          onAirdropAction?.(payload?.address);
        } else if (action === "confirm_transfer") {
          const payload = event.payload as {
            to?: string;
            amountSol?: number;
          } | undefined;
          if (payload?.to && typeof payload.amountSol === "number") {
            onTransferConfirm?.({ to: payload.to, amountSol: payload.amountSol });
          }
        }
      },
      [onAirdropAction, onTransferConfirm],
    );

    const handleDisplayStateChange = useCallback(
      (state: AssistantDisplayState) => {
        if (state === "closed") {
          closePanel();
        }
      },
      [closePanel],
    );

    return (
      <div
        ref={stageRef}
        className={`assistant-scene-root relative w-full min-w-0 flex-1 ${className}`}
      >
        <HoloDock
          ref={holoDockRef}
          items={assistantItems}
          ariaLabel={ariaLabel}
          className="explore-holo-dock"
          onHoverChange={handleHoverChange}
        >
          {children}
        </HoloDock>

        {false ? (
          <button
            type="button"
            onClick={onAssistantAction}
            aria-label="Perguntar ao SolBot IA"
            className="absolute bottom-6 right-1 z-20 flex max-w-[47vw] items-center gap-2.5 rounded-2xl border border-[#14F195]/30 bg-[#080a10]/70 p-2.5 pr-3 text-left shadow-[0_12px_28px_-12px_rgba(0,0,0,0.7)] backdrop-blur-[14px] [-webkit-backdrop-filter:blur(14px)] transition-transform active:scale-95 min-[640px]:hidden"
          >
            <span className="grid h-8 w-8 flex-none place-items-center rounded-xl border border-[#14F195]/30 bg-[#14F195]/15 text-[#14F195]">
              <MessageCircle size={15} strokeWidth={2.3} aria-hidden="true" />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="flex items-center gap-1">
                <span className="truncate text-[10px] font-semibold text-white/85">
                  SolBot IA
                </span>
                <span className="rounded bg-[#9945FF]/15 px-1 text-[8px] font-bold text-[#c28bff]">
                  Voz
                </span>
              </span>
              <span className="truncate text-xs font-bold tracking-tight text-white">
                Perguntar
              </span>
              <span className="truncate text-[9px] font-medium text-[#14F195]">
                Pronto para ajudar
              </span>
            </span>
          </button>
        ) : null}

        {activeCardId && (
          <AssistantScenePanel
            activeCardId={activeCardId}
            panelRef={panelRef}
            address={address}
            network={network}
            isMainnet={isMainnet}
            setMood={setMood}
            onClose={() => {
              closePanel();
            }}
            onAction={handleAction}
            transferNotifierRef={transferNotifierRef}
            onDisplayStateChange={handleDisplayStateChange}
            positionStyle={panelPosition}
            isClosing={isPanelClosing}
          />
        )}
      </div>
    );
  },
);
