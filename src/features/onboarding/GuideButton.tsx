"use client";

import { CircleQuestionMark } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { startTour } from "./onboardingStore";

export function GuideButton() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => {
        startTour();
        if (pathname !== "/" && pathname !== "/overview") router.push("/");
      }}
      className="flex items-center gap-1.5 rounded-full px-2 py-1.5 text-[12px] font-medium text-muted transition-colors hover:text-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <CircleQuestionMark size={16} aria-hidden="true" />
      Guia
    </button>
  );
}
