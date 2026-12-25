import { ExternalLink } from "lucide-react";
import { buttonClassName } from "./button";

// For people who do not have a wallet yet.
export function InstallWalletHint() {
  return (
    <div className="mt-4 flex flex-col items-center gap-3 text-center">
      <a
        href="https://phantom.com/download"
        target="_blank"
        rel="noreferrer"
        className={buttonClassName()}
      >
        Instalar a Phantom
        <ExternalLink size={16} aria-hidden="true" />
      </a>
      <p className="max-w-[36ch] text-pretty text-xs leading-5 text-muted">
        Depois de instalar, recarregue esta página. No celular, abra este site
        pelo navegador que fica dentro do app da Phantom.
      </p>
    </div>
  );
}
