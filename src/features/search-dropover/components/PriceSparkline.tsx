"use client";

import { useMemo, useState, type MouseEvent } from "react";
import type { PricePoint } from "@/hooks/useSolPriceHistory";
import { Activity } from "lucide-react";
import { EmptyHint } from "./DropoverUI";

type PriceSparklineProps = {
  points: PricePoint[];
  period: string;
  isLoading: boolean;
};

type ChartPoint = { x: number; y: number; point: PricePoint };

const CHART_LEFT = 0;
  const CHART_RIGHT = 322;
  const CHART_TOP = 0;
  const CHART_BOTTOM = 60;

export function PriceSparkline({ points, period, isLoading }: PriceSparklineProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const chart = useMemo(() => {
    if (points.length < 2) return null;
    const prices = points.map((point) => point.price);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const range = max - min || 1;
    const width = CHART_RIGHT - CHART_LEFT;
    const height = CHART_BOTTOM - CHART_TOP;

    const coords = points.map((point, index) => {
      const x = CHART_LEFT + (index / (points.length - 1)) * width;
      const y = CHART_BOTTOM - ((point.price - min) / range) * height;
      return { x, y, point };
    });

    const linePath = coords
      .map((coord, index) =>
        `${index === 0 ? "M" : "L"} ${coord.x.toFixed(1)} ${coord.y.toFixed(1)}`,
      )
      .join(" ");
    const areaPath = `${linePath} L ${CHART_RIGHT} ${CHART_BOTTOM} L ${CHART_LEFT} ${CHART_BOTTOM} Z`;

    return { coords, linePath, areaPath };
  }, [points]);

  const handleMouseMove = (event: MouseEvent<SVGSVGElement>) => {
    if (!chart) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const scaledX = (x / rect.width) * 322;
    let nearest = 0;
    let bestDistance = Infinity;
    chart.coords.forEach((coord, index) => {
      const distance = Math.abs(coord.x - scaledX);
      if (distance < bestDistance) {
        bestDistance = distance;
        nearest = index;
      }
    });
    setHoveredIndex(nearest);
  };

  const hovered: ChartPoint | null =
    hoveredIndex !== null && chart ? (chart.coords[hoveredIndex] ?? null) : null;

  if (isLoading) {
    return (
      <div className="sd-chart-loading" aria-hidden="true">
<svg
          className="sd-sparkline"
          viewBox="0 0 322 60"
          preserveAspectRatio="none"
          style={{ width: '100%', height: '60px' }}
        >
          <defs>
            <linearGradient
              id="sd-spark-loading"
              x1="0"
              y1="0"
              x2="1"
              y2="0"
            >
              <stop offset="0%" stopColor="#9945ff" />
              <stop offset="100%" stopColor="#14f195" />
            </linearGradient>
          </defs>
          <path
            d="M0 34 C 60 30, 110 18, 160 26 S 250 38, 322 16"
            fill="none"
            stroke="url(#sd-spark-loading)"
            strokeWidth="2"
            strokeLinecap="round"
            className="sd-chart-loading-line"
          />
        </svg>
      </div>
    );
  }

  if (!chart) {
    return (
      <EmptyHint icon={Activity}>
        Histórico de preço indisponível no momento.
      </EmptyHint>
    );
  }

  return (
    <div className="sd-chart-wrap">
      <svg
        className="sd-sparkline"
        viewBox="0 0 322 60"
        role="img"
        aria-label={`Variação do preço do SOL em ${period}`}
        preserveAspectRatio="none"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoveredIndex(null)}
      >
        <defs>
          <linearGradient id="sd-spark-line" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#9945ff" />
            <stop offset="100%" stopColor="#14f195" />
          </linearGradient>
          <linearGradient id="sd-spark-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9945ff" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#14f195" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={chart.areaPath} fill="url(#sd-spark-fill)" />
        <path
          d={chart.linePath}
          fill="none"
          stroke="url(#sd-spark-line)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="sd-sparkline-line"
        />
        {hovered ? (
          <>
            <line
              x1={hovered.x}
              y1={CHART_TOP}
              x2={hovered.x}
              y2={CHART_BOTTOM}
              stroke="rgba(226,232,240,0.25)"
              strokeDasharray="2 3"
            />
            <circle
              cx={hovered.x}
              cy={hovered.y}
              r="3"
              fill="#14f195"
              stroke="#0b0c10"
              strokeWidth="1.5"
            />
          </>
        ) : null}
      </svg>
      {hovered ? (
        <div className="sd-chart-tooltip" role="tooltip">
          <strong>
            {new Intl.NumberFormat("en-US", {
              style: "currency",
              currency: "USD",
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }).format(hovered.point.price)}
          </strong>
          <span>
            {new Date(hovered.point.time).toLocaleString("pt-BR", {
              day: "2-digit",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        </div>
      ) : null}
    </div>
  );
}
