import { StatusPage } from "@/components/layout/StatusPage";
import { buttonClassName } from "@/components/ui/button";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Página não encontrada | Solana Wallet Hub",
};

export default function NotFound() {
  return (
    <StatusPage
      code="404"
      title="Página não encontrada"
      description="O endereço pode ter mudado ou estar digitado errado."
    >
      <Link href="/" className={buttonClassName()}>
        Voltar ao início
      </Link>
    </StatusPage>
  );
}
