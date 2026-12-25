import { act } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ErrorPage from "@app/error";
import NotFound from "@app/not-found";
import { renderComponent } from "@tests/support/render";

describe("error pages", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("lets the user retry without showing the raw error", () => {
    const retry = vi.fn();
    const { container, unmount } = renderComponent(
      <ErrorPage error={new Error("internal detail")} retry={retry} />,
    );

    act(() => container.querySelector("button")!.click());

    expect(retry).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain("Algo deu errado");
    expect(container.textContent).not.toContain("internal detail");
    unmount();
  });

  it("links back home from a page that does not exist", () => {
    const { container, unmount } = renderComponent(<NotFound />);

    expect(container.textContent).toContain("Página não encontrada");
    expect(container.querySelector("a")?.getAttribute("href")).toBe("/");
    unmount();
  });
});
