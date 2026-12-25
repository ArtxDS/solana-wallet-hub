"use client";

import QRCode from "qrcode";
import { useId, useMemo } from "react";

type SolanaQRProps = {
  address: string;
  size?: number;
};

type QRModules = {
  size: number;
  get(row: number, column: number): number;
};

type QRCodeResult = {
  modules: QRModules;
};

type QRCodeCreate = (
  text: string,
  options: { errorCorrectionLevel: "H" },
) => QRCodeResult;

const createQRCode = (QRCode as unknown as { create: QRCodeCreate }).create;

const DEFAULT_SIZE = 232;
const QUIET_ZONE = 1;
const DOT_RADIUS = 0.4;
const LOGO_RATIO = 0.2;

function buildMatrix(address: string) {
  const qr = createQRCode(address, { errorCorrectionLevel: "H" });
  const n = qr.modules.size;
  const center = n / 2;
  const logoRadius = n * 0.105 + 1;
  let path = "";

  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      if (!qr.modules.get(y, x)) continue;

      const inFinder =
        (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
      if (inFinder) continue;

      const dx = x + 0.5 - center;
      const dy = y + 0.5 - center;
      if (dx * dx + dy * dy < logoRadius * logoRadius) continue;

      const cx = x + 0.5;
      const cy = y + 0.5;
      const r = DOT_RADIUS;
      path += `M${(cx - r).toFixed(3)} ${cy}a${r} ${r} 0 1 0 ${(2 * r).toFixed(3)} 0a${r} ${r} 0 1 0 ${(-2 * r).toFixed(3)} 0Z`;
    }
  }

  return { n, path, logoSize: n * LOGO_RATIO };
}

function FinderPattern({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect
        x={x + 0.5}
        y={y + 0.5}
        width="6"
        height="6"
        rx="1.9"
        fill="none"
        stroke="#2E1065"
        strokeWidth="1"
      />
      <rect
        x={x + 2}
        y={y + 2}
        width="3"
        height="3"
        rx="1.1"
        fill="#2E1065"
      />
    </g>
  );
}

export function SolanaQR({ address, size = DEFAULT_SIZE }: SolanaQRProps) {
  const gradientId = `solana-qr-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const { n, path, logoSize } = useMemo(
    () => buildMatrix(address),
    [address],
  );
  const center = n / 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`${-QUIET_ZONE} ${-QUIET_ZONE} ${n + QUIET_ZONE * 2} ${n + QUIET_ZONE * 2}`}
      role="img"
      aria-label="QR code do endereço da carteira Solana"
    >
      <defs>
        <linearGradient
          id={gradientId}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="0"
          x2={n}
          y2={n}
        >
          <stop offset="0" stopColor="#4C1D95" />
          <stop offset="1" stopColor="#0B6B5D" />
        </linearGradient>
      </defs>

      <path d={path} fill={`url(#${gradientId})`} />
      <FinderPattern x={0} y={0} />
      <FinderPattern x={n - 7} y={0} />
      <FinderPattern x={0} y={n - 7} />
      <image
        href="/solana-logo.svg"
        x={center - logoSize / 2}
        y={center - logoSize / 2}
        width={logoSize}
        height={logoSize}
      />
    </svg>
  );
}
