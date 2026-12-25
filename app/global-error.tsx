"use client";

import { StatusPage } from "@/components/layout/StatusPage";
import { Button } from "@/components/ui/button";
import { useEffect } from "react";
import "./globals.css";

type GlobalErrorProps = {
  error: unknown;
  retry: () => void;
};

// Replaces the root layout when it fails, so it brings its own <html> and styles.
export default function GlobalError({ error, retry }: GlobalErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="pt-BR" data-theme="dark" className="h-full antialiased">
      <body className="min-h-dvh bg-background font-sans text-foreground">
        <title>Algo deu errado | Solana Wallet Hub</title>
        <main>
          <StatusPage
            title="Algo deu errado"
            description="Não foi possível abrir o Solana Wallet Hub. Se você acabou de enviar SOL, confira seu histórico antes de repetir."
          >
            <Button onClick={() => retry()}>Tentar de novo</Button>
          </StatusPage>
        </main>
      </body>
    </html>
  );
}
