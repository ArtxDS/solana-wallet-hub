import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stubBrowserApis } from "@tests/support/browser";
import { renderComponent, type RenderResult } from "@tests/support/render";

const KEY = "solana-wallet-hub:onboarding";
const FIRST_QUESTION = "Qual é a sua experiência com Solana?";

const app = vi.hoisted(() => ({
  network: "devnet",
  isMainnet: false,
  setNetwork: vi.fn(),
  openAssistant: vi.fn(),
  playClick: vi.fn(),
}));

vi.mock("@/providers/SolanaProvider", () => ({ useSolanaNetwork: () => app }));
vi.mock("@/features/assistant", () => ({ useAssistantLauncher: () => app }));
vi.mock("@/utils/click-sound", () => ({
  playClick: app.playClick,
  prepareClick: vi.fn(),
}));

let view: RenderResult | null = null;
let targets: HTMLElement[] = [];

function addTarget(name: string, visible = true) {
  const element = document.createElement("div");
  element.dataset.tour = name;
  element.scrollIntoView = vi.fn();
  const size = visible ? 100 : 0;
  element.getBoundingClientRect = () => new DOMRect(200, 200, size, size);
  document.body.appendChild(element);
  targets.push(element);
}

// The phase lives in the module, so each test loads a fresh copy.
async function open() {
  vi.resetModules();
  const { Onboarding } = await import("@/features/onboarding");
  view = renderComponent(<Onboarding />);
}

const text = () => view!.container.textContent ?? "";

const progress = () =>
  view!.container
    .querySelector('[role="progressbar"]')
    ?.getAttribute("aria-valuenow");

async function wait(ms: number) {
  await act(() => vi.advanceTimersByTimeAsync(ms));
}

function findButton(label: string) {
  const button = Array.from(view!.container.querySelectorAll("button")).find(
    (candidate) => candidate.textContent?.includes(label),
  );
  if (!button) throw new Error(`No button "${label}"`);
  return button;
}

async function click(label: string) {
  act(() => findButton(label).click());
  await wait(300);
}

async function press(key: string, init: KeyboardEventInit = {}) {
  act(() => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key, ...init }));
  });
  await wait(50);
}

async function answer(...labels: string[]) {
  for (const label of labels) await click(label);
  await wait(1500);
}

const startTour = () =>
  answer("Sou iniciante", "Já tenho", "Pegar SOL de teste");

describe("onboarding", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    stubBrowserApis();
    localStorage.clear();
    app.isMainnet = false;
    app.setNetwork.mockClear();
    app.openAssistant.mockClear();
    app.playClick.mockClear();
    addTarget("assistant");
    addTarget("balance");
    addTarget("faucet");
  });

  afterEach(() => {
    view?.unmount();
    view = null;
    targets.forEach((element) => element.remove());
    targets = [];
    vi.useRealTimers();
  });

  describe("questions", () => {
    it("fills the progress as each one is answered", async () => {
      await open();
      expect(text()).toContain(FIRST_QUESTION);
      expect(progress()).toBe("0");

      await click("Já tenho experiência");
      expect(text()).toContain("Qual rede você vai usar?");
      expect(progress()).toBe("1");

      await click("Mainnet");
      expect(text()).toContain("O que você quer fazer primeiro?");
      expect(progress()).toBe("2");
    });

    it("goes back keeping the previous answer marked", async () => {
      await open();
      await click("Sou iniciante");
      await click("Voltar");

      expect(text()).toContain(FIRST_QUESTION);
      expect(progress()).toBe("0");
      expect(findButton("Sou iniciante").getAttribute("aria-pressed")).toBe(
        "true",
      );
    });

    it("does not answer the next question on a double click", async () => {
      await open();
      const button = findButton("Sou iniciante");
      act(() => button.click());
      act(() => button.click());
      await wait(300);

      expect(progress()).toBe("1");
      expect(app.playClick).toHaveBeenCalledTimes(1);
    });

    it("asks beginners about their wallet instead of the network", async () => {
      await open();
      await click("Sou iniciante");
      expect(text()).toContain("Você já tem uma carteira?");

      await click("Ainda não");
      expect(text()).toContain("O que você quer aprender primeiro?");
      expect(text()).toContain("Criar uma carteira");

      await click("Voltar");
      await click("Já tenho");
      expect(text()).toContain("Conectar a carteira");
    });

    it("offers test SOL to experienced users only on Devnet", async () => {
      await open();
      await click("Já tenho experiência");
      await click("Mainnet");
      expect(text()).not.toContain("Pegar SOL de teste");

      await click("Voltar");
      await click("Devnet");
      expect(text()).toContain("Pegar SOL de teste");
    });

    it("starts beginners on Devnet even after picking Mainnet and going back", async () => {
      await open();
      await click("Já tenho experiência");
      await click("Mainnet");
      await click("Voltar");
      await click("Voltar");
      await startTour();

      expect(app.setNetwork).toHaveBeenCalledExactlyOnceWith("devnet");
    });

    it("applies the network and opens the chosen area after the intro", async () => {
      await open();
      await click("Já tenho experiência");
      await click("Mainnet");
      await click("Enviar SOL");

      expect(app.setNetwork).toHaveBeenCalledWith("mainnet-beta");
      expect(document.documentElement.dataset.onboarding).toBe("intro");
      expect(app.openAssistant).not.toHaveBeenCalled();

      await wait(2000);
      expect(text()).toBe("");
      expect(document.documentElement.dataset.onboarding).toBeUndefined();
      expect(app.openAssistant).toHaveBeenCalledExactlyOnceWith("send");
    });

    it("opens nothing for who only wants to explore", async () => {
      await open();
      await answer("Já tenho experiência", "Devnet", "Só explorar");

      expect(text()).toBe("");
      expect(app.openAssistant).not.toHaveBeenCalled();
    });

    it("asks only once", async () => {
      await open();
      await answer("Já tenho experiência", "Devnet", "Só explorar");
      expect(localStorage.getItem(KEY)).toBe("done");

      view!.unmount();
      await open();
      expect(text()).toBe("");
    });

    it("does not ask on every visit when the browser blocks storage", async () => {
      vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
        throw new Error("blocked");
      });
      await open();

      expect(text()).toBe("");
    });
  });

  describe("guide", () => {
    it("walks beginners through each area and then opens the chosen one", async () => {
      await open();
      await startTour();
      expect(text()).toContain("1 de 3");
      expect(text()).toContain("Seu assistente");

      app.playClick.mockClear();
      await click("Próximo");
      expect(app.playClick).toHaveBeenCalledTimes(1);
      expect(text()).toContain("Sua carteira e seu saldo");

      await click("Voltar");
      expect(text()).toContain("1 de 3");

      await press("ArrowRight");
      await press("ArrowRight");
      expect(text()).toContain("3 de 3");
      expect(app.openAssistant).not.toHaveBeenCalled();

      await click("Concluir");
      expect(text()).toBe("");
      expect(app.openAssistant).toHaveBeenCalledExactlyOnceWith("faucet");
    });

    it("leaves out areas that are not on screen", async () => {
      addTarget("search", false);
      addTarget("price");
      await open();
      await startTour();

      expect(text()).toContain("1 de 4");
    });

    it("ends by explaining the numbers in the footer", async () => {
      addTarget("network");
      addTarget("metrics");
      await open();
      await startTour();
      for (let step = 1; step < 5; step++) await press("ArrowRight");

      expect(text()).toContain("5 de 5");
      const terms = Array.from(
        view!.container.querySelectorAll("dt"),
        (term) => term.textContent,
      );
      expect(terms).toEqual(["TPS", "Min Fee", "Block time"]);
    });

    it("explains how to get a wallet to who does not have one", async () => {
      await open();
      await answer("Sou iniciante", "Ainda não", "Criar uma carteira");
      await press("ArrowRight");

      expect(text()).toContain("instale, crie a sua e volte aqui");
    });

    it("does not promise test SOL on the real network", async () => {
      app.isMainnet = true;
      await open();
      await startTour();
      await press("ArrowRight");
      await press("ArrowRight");

      expect(text()).toContain("Você está na rede real");
      expect(text()).not.toContain("Peça um pouco aqui");
    });

    it.each([
      ["the button", () => click("Pular guia")],
      ["Esc", () => press("Escape")],
    ])("can be skipped with %s, without opening anything", async (_, skip) => {
      await open();
      await startTour();
      await skip();

      expect(text()).toBe("");
      expect(app.openAssistant).not.toHaveBeenCalled();
    });

    it("keeps the search shortcut from opening behind it", async () => {
      const pageShortcut = vi.fn();
      await open();
      await startTour();
      window.addEventListener("keydown", pageShortcut);

      await press("k", { metaKey: true });

      expect(pageShortcut).not.toHaveBeenCalled();
      window.removeEventListener("keydown", pageShortcut);
    });
  });
});
