"use client";

import { QueryProvider } from "@/providers/QueryProvider";
import { SolanaProvider } from "@/providers/SolanaProvider";
import { AssistantLauncherProvider } from "@/features/assistant";
import { MascotProvider } from "@/features/mascot";
import { ToastProvider } from "@artxds/widget-kit";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <QueryProvider>
        <SolanaProvider>
          <AssistantLauncherProvider>
            <MascotProvider>{children}</MascotProvider>
          </AssistantLauncherProvider>
        </SolanaProvider>
      </QueryProvider>
    </ToastProvider>
  );
}
