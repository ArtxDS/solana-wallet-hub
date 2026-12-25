"use client";

import Link from "next/link";
import React, {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { useHoloPhysics } from "./useHoloPhysics";
import type { HoloDockHandle, HoloDockProps, HoloItem } from "./types";

export type { HoloDockHandle, HoloDockProps, HoloItem };

export const HoloDock = forwardRef<HoloDockHandle, HoloDockProps>(
  function HoloDock(
    {
      items,
      children,
      onHoverChange,
      ariaLabel,
      entrance = "pop",
      className = "",
    },
    ref
  ) {
    const stageRef = useRef<HTMLElement | null>(null);
    const itemRefs = useRef<(HTMLElement | null)[]>([]);
    const pathRefs = useRef<(SVGPathElement | null)[]>([]);

    const [hoverIndex, setHoverIndex] = useState<number>(-1);

    const { replayEntrance } = useHoloPhysics({
      items,
      entrance,
      stageRef,
      itemRefs,
      pathRefs,
      hoverIndex,
    });

    useImperativeHandle(
      ref,
      () => ({
        replayEntrance,
      }),
      [replayEntrance]
    );

    const handleItemEnter = useCallback(
      (index: number) => {
        setHoverIndex(index);
        const item = items[index];
        const el = itemRefs.current[index];
        if (item && el && onHoverChange) {
          onHoverChange({
            id: item.id,
            element: el,
            mood: item.mood || (item.disabled ? "confused" : "happy"),
          });
        }
      },
      [items, onHoverChange]
    );

    const handleItemLeave = useCallback(() => {
      setHoverIndex(-1);
      if (onHoverChange) {
        onHoverChange(null);
      }
    }, [onHoverChange]);

    return (
      <nav
        ref={stageRef}
        aria-label={ariaLabel}
        className={`holo-dock-stage relative w-full flex-1 max-w-[1100px] min-h-[400px] sm:min-h-[440px] mx-auto select-none ${className}`}
      >
        <svg
          className="holo-dock-lines absolute inset-0 w-full h-full pointer-events-none z-[3]"
          aria-hidden="true"
        >
          {items.map((_, i) => (
            <path
              key={i}
              ref={(el) => {
                pathRefs.current[i] = el;
              }}
              className="holo-line"
            />
          ))}
        </svg>

        <div
          data-tour="assistant"
          className="holo-dock-center absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2 z-[5] pointer-events-auto"
          onClick={replayEntrance}
          title="Clique para repetir projeção"
        >
          {children}
        </div>

        {items.map((item, idx) => {
          const isButton = !item.href || item.disabled;
          const commonClasses = `holo-item absolute left-0 top-0 z-10 flex items-center gap-2.5 sm:gap-3 p-2.5 pr-3.5 sm:p-3 sm:pr-4 rounded-[22px] text-left transition-[border-color,box-shadow] duration-200 outline-none ${
            item.disabled ? "dim opacity-70 cursor-not-allowed" : "cursor-pointer"
          }`;

          const content = (
            <>
              <span className="holo-icon flex-none w-8 h-8 sm:w-[38px] sm:h-[38px] rounded-[13px] grid place-items-center">
                {item.icon}
              </span>
              <span className="holo-text flex flex-col min-w-0 max-w-[130px] sm:max-w-[160px]">
                <b className="text-[13px] sm:text-[14px] font-semibold text-white truncate">
                  {item.title}
                </b>
                {item.subtitle && (
                  <small className="text-[11px] sm:text-[12px] text-muted truncate">
                    {item.subtitle}
                  </small>
                )}
              </span>
              <span
                role="button"
                tabIndex={item.onArrowClick ? 0 : -1}
                aria-label={`Ação direta: ${item.title}`}
                className="holo-arrow relative hidden before:absolute before:-inset-2.5 before:content-[''] sm:grid flex-none w-[26px] h-[26px] rounded-full place-items-center text-[13px] text-muted/70 transition-transform group-hover:translate-x-0.5 hover:scale-110 active:scale-95"
                onClick={(e) => {
                  if (item.onArrowClick) {
                    e.stopPropagation();
                    item.onArrowClick();
                  }
                }}
                onKeyDown={(e) => {
                  if (item.onArrowClick && (e.key === "Enter" || e.key === " ")) {
                    e.stopPropagation();
                    e.preventDefault();
                    item.onArrowClick();
                  }
                }}
              >
                →
              </span>
              {item.badge && (
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-positive opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-positive" />
                </span>
              )}
            </>
          );

          if (!isButton && item.href) {
            return (
              <Link
                key={item.id}
                href={item.href}
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                className={commonClasses}
                data-mood={item.mood || "happy"}
                data-tour={item.id}
                onMouseEnter={() => handleItemEnter(idx)}
                onMouseLeave={handleItemLeave}
                onFocus={() => handleItemEnter(idx)}
                onBlur={handleItemLeave}
              >
                {content}
              </Link>
            );
          }

          return (
            <button
              key={item.id}
              type="button"
              ref={(el) => {
                itemRefs.current[idx] = el;
              }}
              className={commonClasses}
              aria-disabled={item.disabled ? "true" : undefined}
              data-mood={item.mood || (item.disabled ? "confused" : "happy")}
              data-tour={item.id}
              onClick={item.disabled ? undefined : item.onSelect}
              onMouseEnter={() => handleItemEnter(idx)}
              onMouseLeave={handleItemLeave}
              onFocus={() => handleItemEnter(idx)}
              onBlur={handleItemLeave}
            >
              {content}
            </button>
          );
        })}
      </nav>
    );
  }
);
