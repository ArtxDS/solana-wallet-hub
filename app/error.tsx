"use client";

import { StatusPage } from "@/components/layout/StatusPage";
import { Button, buttonClassName } from "@/components/ui/button";
import Link from "next/link";
import { useEffect } from "react";

type ErrorPageProps = {
  error: unknown;
  retry: () => void;
};

export default function ErrorPage({ error, retry }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusPage
      title="Algo deu errado"
      description="Não foi possível carregar esta página. Se você acabou de enviar SOL, confira seu histórico antes de repetir."
    >
      <Button onClick={() => retry()}>Tentar de novo</Button>
      <Link href="/" className={buttonClassName("secondary")}>
        Voltar ao início
      </Link>
    </StatusPage>
  );
}
