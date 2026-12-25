"use client";

import { useSolanaNetwork } from "@/providers/SolanaProvider";
import { getExplorerUrl } from "@/lib/solana/config";
import { shortenAddress } from "@/lib/solana/format";
import { cn } from "@/utils/cn";
import { Badge, type BadgeTone } from "@artxds/widget-kit";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Copy,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export function CopyButton({
  value,
  label = "Copiar",
  className,
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    },
    [],
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={cn("sd-icon-button", className)}
      aria-label={copied ? "Copiado" : label}
      title={copied ? "Copiado" : label}
    >
      {copied ? (
        <Check size={13} aria-hidden="true" />
      ) : (
        <Copy size={13} aria-hidden="true" />
      )}
    </button>
  );
}

export function AddressDisplay({
  address,
  explorerType = "address",
  className,
}: {
  address: string;
  explorerType?: "address" | "tx";
  className?: string;
}) {
  const { network } = useSolanaNetwork();

  return (
    <span className={cn("sd-address-display", className)}>
      <code>{shortenAddress(address, 5)}</code>
      <CopyButton value={address} label="Copiar endereço" />
      <a
        href={getExplorerUrl(explorerType, address, network)}
        target="_blank"
        rel="noreferrer noopener"
        className="sd-icon-button"
        aria-label="Abrir no Solana Explorer"
        title="Abrir no Solana Explorer"
      >
        <ArrowUpRight size={13} aria-hidden="true" />
      </a>
    </span>
  );
}

export function NetworkBadge() {
  const { networkLabel, isMainnet } = useSolanaNetwork();

  return (
    <Badge tone={isMainnet ? "green" : "cyan"} dot>
      {networkLabel}
    </Badge>
  );
}

export function InspectorHeader({
  onBack,
  typeLabel,
  tone = "purple",
  badges,
}: {
  onBack: () => void;
  typeLabel: string;
  tone?: BadgeTone;
  badges?: ReactNode;
}) {
  return (
    <div className="sd-toolbar">
      <button type="button" onClick={onBack} className="sd-back-button">
        <ArrowLeft size={14} aria-hidden="true" />
        Visão Geral
      </button>
      <div className="sd-toolbar-badges">
        <Badge tone={tone}>{typeLabel}</Badge>
        {badges}
      </div>
    </div>
  );
}

export function DropoverSection({
  title,
  meta,
  children,
  className,
}: {
  title: string;
  meta?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("sd-section", className)}>
      <div className="sd-section-head">
        <h3>{title}</h3>
        {meta ? <span>{meta}</span> : null}
      </div>
      {children}
    </section>
  );
}

export function InfoRow({
  label,
  value,
  mono,
}: {
  label: string;
  value: ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="sd-info-row">
      <span>{label}</span>
      <span className={cn("sd-info-value", mono && "sd-mono")}>{value}</span>
    </div>
  );
}

export function SkeletonBlock({
  className,
  rounded = "rounded-md",
}: {
  className?: string;
  rounded?: string;
}) {
  return (
    <span
      className={cn("sd-skeleton", rounded, className)}
      aria-hidden="true"
    />
  );
}

export function VariantIcon({
  icon: Icon,
  tone = "purple",
}: {
  icon: LucideIcon;
  tone?: "purple" | "green" | "amber";
}) {
  return (
    <span className={cn("sd-variant-icon", `sd-variant-icon--${tone}`)}>
      <Icon size={20} aria-hidden="true" />
    </span>
  );
}

export function EmptyHint({
  icon: Icon,
  children,
}: {
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <div className="sd-empty-hint max-sm:my-2">
      <Icon size={15} aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

export function Tooltip({
  content,
  children,
}: {
  content: ReactNode;
  children: ReactNode;
}) {
  const [isVisible, setIsVisible] = useState(false);
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isVisible || !wrapperRef.current || !tooltipRef.current) return;

    const wrapper = wrapperRef.current;
    const tooltip = tooltipRef.current;

    const rect = wrapper.getBoundingClientRect();
    const tooltipRect = tooltip.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    const gap = 8;
    let top = rect.bottom + gap;
    let left = rect.left + rect.width / 2 - tooltipRect.width / 2;

    if (left < 8) left = 8;
    if (left + tooltipRect.width > viewportWidth - 8) {
      left = viewportWidth - tooltipRect.width - 8;
    }
    if (top + tooltipRect.height > viewportHeight - 8) {
      top = rect.top - tooltipRect.height - gap;
    }

    tooltip.style.top = `${top}px`;
    tooltip.style.left = `${left}px`;
  }, [isVisible]);

  const tooltipContent = isVisible ? (
    <div
      ref={tooltipRef}
      className="sd-tooltip"
      role="tooltip"
      style={{ position: "fixed", zIndex: 9999 }}
    >
      {content}
    </div>
  ) : null;

  return (
    <span
      ref={wrapperRef}
      className="sd-tooltip-wrapper"
      onMouseEnter={() => setIsVisible(true)}
      onMouseLeave={() => setIsVisible(false)}
    >
      {children}
      {createPortal(tooltipContent, document.body)}
    </span>
  );
}
