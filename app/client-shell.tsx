"use client";

import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { MascotWithEvents } from "@/features/mascot";
import {
  Onboarding,
  onboardingInitScript,
  useOnboardingPhase,
} from "@/features/onboarding";
import { AppProviders } from "@/providers";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import "./globals.css";
import "./mobile-nav.css";
import "@artxds/widget-kit/styles";
import "@/features/assistant/assistant-scene.css";
import "@/features/onboarding/onboarding.css";
import "@/features/search-dropover/search-dropover.css";
import "@/features/wallet/wallet-menu.css";

const themeInitScript = `(function(){try{document.documentElement.dataset.theme="dark";var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content","#080a10");}catch(e){}})();`;

const MOBILE_QUERY = "(max-width: 639px)";

export function ClientShell({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const isSearchRoute = pathname === "/search";
  const isChatRoute = pathname === "/chat";
  const isHomeRoute = pathname === "/" || pathname === "/overview";
  const onboardingPhase = useOnboardingPhase();
  const isOnboarding =
    isHomeRoute &&
    onboardingPhase !== "unknown" &&
    onboardingPhase !== "done";
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia(MOBILE_QUERY);
    const update = () => setIsMobile(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, []);

  const isSearchMobileRoute = isSearchRoute && isMobile;
  const isChatMobileRoute = isChatRoute && isMobile;

  let mainClassName =
    "min-h-[calc(100dvh-10rem)] mx-auto max-w-310 px-4 pb-[calc(var(--mobile-nav-clearance)+0.5rem+env(safe-area-inset-bottom))] pt-[4.75rem] min-[640px]:px-5 min-[640px]:pb-[calc(2.75rem+env(safe-area-inset-bottom))] min-[640px]:pt-[7.25rem] lg:px-8";

  if (isChatMobileRoute) {
    mainClassName = "h-[100dvh] max-w-none overflow-hidden px-0 pb-0 pt-0";
  } else if (isSearchMobileRoute) {
    mainClassName = "min-h-[calc(100dvh-140px)] max-w-none px-0 pt-0 pb-0";
  }

  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: themeInitScript + onboardingInitScript,
        }}
      />
      <AppProviders>
        {/* While onboarding is open, nothing behind it can be used. */}
        <div className="contents" inert={isOnboarding}>
          {!isSearchRoute && !isChatMobileRoute && (
            <Header disableShadow={isSearchMobileRoute} />
          )}
          <main className={`w-full overflow-x-clip ${mainClassName}`}>
            {children}
          </main>

          {!isSearchRoute && !isChatMobileRoute && <Footer />}
          <MobileBottomNav />
          {!isSearchRoute && !isChatMobileRoute && (
            <MascotWithEvents size="fixed" />
          )}
        </div>
        {isHomeRoute ? <Onboarding /> : null}
      </AppProviders>
    </>
  );
}
