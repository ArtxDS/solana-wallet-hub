"use client";

import { OPEN_SEARCH_EVENT } from "@/features/search-dropover";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

type TabId = "home" | "assistente" | "busca";

function getActiveTab(pathname: string): TabId {
  if (pathname === "/search") return "busca";
  if (pathname === "/chat") return "assistente";
  return "home";
}

export function MobileBottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [pressedTab, setPressedTab] = useState<TabId | null>(null);
  const activeTab = getActiveTab(pathname);

  useEffect(() => {
    if (pathname !== "/search") {
      setTimeout(() => setKeyboardOpen(false), 0);
      return;
    }
    const vv = window.visualViewport;
    if (!vv) return;
    const base = vv.height;
    const update = () => setKeyboardOpen(vv.height < base * 0.75);
    setTimeout(update, 0);
    vv.addEventListener("resize", update);
    return () => vv.removeEventListener("resize", update);
  }, [pathname]);

  const openSearch = () => {
    setPressedTab("busca");
    setTimeout(() => setPressedTab(null), 150);
    const mql = window.matchMedia("(max-width: 639px)");
    if (!mql.matches) {
      document.dispatchEvent(new Event(OPEN_SEARCH_EVENT));
    }
    router.push("/search");
  };

  const openAssistente = useCallback(() => {
    setPressedTab("assistente");
    setTimeout(() => setPressedTab(null), 150);
    router.push("/chat");
  }, [router]);

  const openHome = useCallback(() => {
    setPressedTab("home");
    setTimeout(() => setPressedTab(null), 150);
    router.push("/");
  }, [router]);

  if (pathname === "/chat") return null;

  return (
    <nav
      className={`pointer-events-none fixed bottom-[calc(0.5rem+env(safe-area-inset-bottom))] left-1/2 z-[60] h-[76px] w-[min(100%-1rem,360px)] -translate-x-1/2 transition-opacity duration-150 min-[640px]:hidden ${keyboardOpen ? "opacity-0" : "opacity-100"}`}
      aria-label="Navegação mobile"
      data-tour="nav"
    >
      <svg
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[76px] w-full drop-shadow-[0_12px_32px_rgba(0,0,0,0.85)]"
        aria-hidden="true"
        fill="none"
        viewBox="0 0 330 76"
      >
        <defs>
          <linearGradient id="notchBorder" x1="0%" x2="100%" y1="0%" y2="100%">
            <stop offset="0%" stopColor="#32353b" stopOpacity="0.9" />
            <stop offset="35%" stopColor="#14F195" stopOpacity="0.35" />
            <stop offset="50%" stopColor="#9945FF" stopOpacity="0.6" />
            <stop offset="65%" stopColor="#00eefc" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#32353b" stopOpacity="0.9" />
          </linearGradient>
          <linearGradient id="notchFill" x1="50%" x2="50%" y1="0%" y2="100%">
            <stop offset="0%" stopColor="#141824" stopOpacity="0.97" />
            <stop offset="100%" stopColor="#0b0e14" stopOpacity="0.98" />
          </linearGradient>
        </defs>
        <path
          d="M 24 16 H 118 C 134 16, 137 2, 165 2 C 193 2, 196 16, 212 16 H 306 C 318 16, 328 26, 328 38 V 52 C 328 64, 318 74, 306 74 H 24 C 12 74, 2 64, 2 52 V 38 C 2 26, 12 16, 24 16 Z"
          fill="url(#notchFill)"
          stroke="url(#notchBorder)"
          strokeWidth="1.2"
        />
      </svg>

      <div className="pointer-events-auto relative z-10 flex h-[76px] w-full items-center justify-between px-3 pt-2">
        <div className="flex-1 flex justify-center pt-2">
          <button
            type="button"
            onClick={openHome}
            aria-label="Home"
            data-active={activeTab === "home" ? "true" : "false"}
            className={`group flex min-w-0 flex-col items-center justify-center px-4 py-1 text-inherit outline-none transition-all duration-200 focus-visible:rounded-lg focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14F195]/45 active:scale-[0.92] active:[&_svg]:scale-[0.88] active:[&_svg]:duration-150 ${pressedTab === "home" ? "scale-[0.92]" : ""}`}
          >
            <div className="relative">
              <svg
                className={`w-5 h-5 stroke-[2] transition-transform duration-200 drop-shadow ${activeTab === "home" ? "text-emerald-400 group-hover:scale-110 drop-shadow-[0_0_8px_rgba(20,241,149,0.35)]" : "text-slate-400 group-hover:scale-110"}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline
                  points="9 22 9 12 15 12 15 22"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <span
              className={`text-[10px] font-semibold tracking-tight mt-2 flex items-center gap-1 ${activeTab === "home" ? "text-emerald-300" : "text-slate-500"}`}
            >
              Home
              {activeTab === "home" && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 opacity-90" />
              )}
            </span>
          </button>
        </div>

        <div className="relative -top-5 flex flex-col items-center z-30 mx-1">
          <div
            className={`absolute inset-0 rounded-full bg-gradient-to-tr from-[#9945FF] to-[#14F195] blur-sm opacity-25`}
          />

          <button
            type="button"
            onClick={openAssistente}
            aria-label="Abrir assistente"
            data-active={activeTab === "assistente" ? "true" : "false"}
            className={`group relative z-[5] h-[54px] w-[54px] rounded-full bg-gradient-to-tr from-[#9945FF] via-[#00eefc] to-[#14F195] p-[2px] shadow-[0_4px_12px_rgba(153,69,255,0.12),0_0_8px_rgba(20,241,149,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14F195]/45 active:translate-y-0 active:scale-95 active:[&_svg]:scale-[0.88] ${pressedTab === "assistente" ? "scale-[0.92]" : ""}`}
          >
            <div className="flex h-full w-full items-center justify-center rounded-full border border-white/10 bg-gradient-to-b from-[#131722] to-[#090b10]">
              <svg
                className={`w-6 h-6 stroke-[2] ${activeTab === "assistente" ? "text-emerald-300" : "text-white"} transition-all duration-300`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </button>

          <span
            className={`text-[10px] font-bold tracking-tight mt-5 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] flex items-center gap-1 relative z-10 ${activeTab === "assistente" ? "text-white" : "text-slate-400"}`}
          >
            Assistente
            <span
              className={`w-1 h-1 rounded-full ${activeTab === "assistente" ? "bg-[#14F195]" : "bg-slate-500"}`}
            />
          </span>
        </div>

        <div className="flex-1 flex justify-center pt-2">
          <button
            type="button"
            onClick={openSearch}
            aria-label="Busca"
            data-active={activeTab === "busca" ? "true" : "false"}
            className={`group flex min-w-0 flex-col items-center justify-center px-4 py-1 text-inherit outline-none transition-all duration-200 focus-visible:rounded-lg focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14F195]/45 active:scale-[0.92] active:[&_svg]:scale-[0.88] active:[&_svg]:duration-150 ${pressedTab === "busca" ? "scale-[0.92]" : ""}`}
          >
            <div className="relative">
              <svg
                className={`w-5 h-5 stroke-[1.9] transition-transform duration-200 ${activeTab === "busca" ? "text-blue-400 group-hover:scale-110 drop-shadow-[0_0_8px_rgba(56,189,248,0.35)]" : "text-slate-400 group-hover:scale-110 group-hover:text-slate-100"}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <circle
                  cx="11"
                  cy="11"
                  r="8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="m21 21-4.3-4.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <span
              className={`text-[10px] font-medium tracking-tight mt-2 flex items-center gap-1 ${activeTab === "busca" ? "text-blue-400" : "text-slate-400"} group-hover:text-slate-200`}
            >
              Busca
              {activeTab === "busca" && (
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400 opacity-90" />
              )}
            </span>
          </button>
        </div>
      </div>
    </nav>
  );
}
