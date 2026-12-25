import type { ReactNode } from "react";

type StatusPageProps = {
  code?: string;
  title: string;
  description: string;
  children: ReactNode;
};

export function StatusPage({ code, title, description, children }: StatusPageProps) {
  return (
    <section className="flex min-h-[60dvh] flex-col items-center justify-center px-4 text-center">
      {code ? (
        <p className="font-mono text-sm font-semibold text-secondary">{code}</p>
      ) : null}
      <h1 className="mt-3 text-balance text-3xl font-bold tracking-tight text-strong min-[640px]:text-4xl">
        {title}
      </h1>
      <p className="mt-3 max-w-md text-pretty text-sm leading-6 text-muted min-[640px]:text-base">
        {description}
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">{children}</div>
    </section>
  );
}
