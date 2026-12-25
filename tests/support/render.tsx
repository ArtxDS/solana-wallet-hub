import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { ReactNode } from "react";

export type RenderResult = {
  container: HTMLElement;
  root: Root;
  unmount: () => void;
};

export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
}

export function renderComponent(node: ReactNode): RenderResult {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);

  act(() => {
    root.render(node);
  });

  return {
    container,
    root,
    unmount: () => {
      act(() => root.unmount());
      container.remove();
    },
  };
}

export function renderWithProviders(node: ReactNode): RenderResult & {
  client: QueryClient;
} {
  const client = createTestQueryClient();
  const result = renderComponent(
    <QueryClientProvider client={client}>{node}</QueryClientProvider>,
  );

  return { ...result, client };
}
