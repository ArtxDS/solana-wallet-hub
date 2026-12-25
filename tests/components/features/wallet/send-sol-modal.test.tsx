import { act } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SendSolModal } from "@/features/wallet/SendSolModal";
import { renderComponent } from "@tests/support/render";

const FROM = "11111111111111111111111111111111";
const TO = "So11111111111111111111111111111111111111112";

const mocks = vi.hoisted(() => ({
  balance: 1 as number | null,
  isMainnet: false,
  sendTransfer: vi.fn(),
  showToast: vi.fn(),
}));

vi.mock("@solana/wallet-adapter-react", () => {
  const publicKey = { toBase58: () => FROM };
  return { useWallet: () => ({ publicKey }) };
});
vi.mock("@artxds/widget-kit", () => ({
  useToast: () => ({ showToast: mocks.showToast }),
}));
vi.mock("@/hooks/useSolanaBalance", () => ({
  useSolanaBalance: () => ({ balance: mocks.balance }),
}));
vi.mock("@/providers/SolanaProvider", () => ({
  useSolanaNetwork: () => ({
    networkLabel: mocks.isMainnet ? "Mainnet" : "Devnet",
    isMainnet: mocks.isMainnet,
  }),
}));
vi.mock("@/features/wallet/hooks/useSolTransfer", () => ({
  useSolTransfer: () => ({ sendTransfer: mocks.sendTransfer }),
}));

const dialog = () => document.querySelector<HTMLElement>("[role=dialog]")!;
const button = (label: string) =>
  Array.from(dialog().querySelectorAll("button")).find(
    (item) => item.textContent?.trim() === label,
  )!;
const click = (label: string) => act(async () => button(label).click());

function type(name: string, value: string) {
  const input = dialog().querySelector<HTMLInputElement>(`input[name=${name}]`)!;
  act(() => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )!.set!.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

async function review(to: string, amount: string) {
  type("send-sol-to", to);
  type("send-sol-amount", amount);
  await click("Revisar envio");
}

describe("SendSolModal", () => {
  const onClose = vi.fn();
  let rendered: ReturnType<typeof renderComponent>;

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.balance = 1;
    mocks.isMainnet = false;
    rendered = renderComponent(<SendSolModal open onClose={onClose} />);
    return () => rendered.unmount();
  });

  it("sends only after the user reviews the full address and the total", async () => {
    mocks.sendTransfer.mockResolvedValue({ signature: "sig" });

    await review(` ${TO} `, "0,25");

    expect(dialog().textContent).toContain(TO);
    expect(dialog().textContent).toContain("0,250005 SOL");
    expect(mocks.sendTransfer).not.toHaveBeenCalled();

    await click("Confirmar envio");

    expect(mocks.sendTransfer).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ to: TO, amountSol: 0.25 }),
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["not-an-address", "0,1", "Endereço de destino inválido."],
    [FROM, "0,1", "O destino deve ser diferente da origem."],
    [TO, "0", "Valor de transferência inválido."],
    [TO, "1,234.56", "Valor de transferência inválido."],
    [TO, "1", "Saldo insuficiente para o valor e a taxa."],
  ])("stops %s / %s before the review", async (to, amount, message) => {
    await review(to, amount);

    expect(dialog().querySelector("[role=alert]")?.textContent).toBe(message);
    expect(button("Confirmar envio")).toBeUndefined();
  });

  it("leaves room for the fee when sending everything", async () => {
    type("send-sol-to", TO);
    await click("MÁX");
    await click("Revisar envio");

    expect(dialog().textContent).toContain("0,999995 SOL");
    expect(button("Confirmar envio")).toBeDefined();
  });

  it("warns about real money on Mainnet", async () => {
    mocks.isMainnet = true;
    act(() => rendered.root.render(<SendSolModal open onClose={onClose} />));
    await review(TO, "0,1");

    expect(dialog().textContent).toContain("SOL real");
  });

  it("stays open to try again when the wallet refuses", async () => {
    mocks.sendTransfer.mockRejectedValue(new Error("User rejected the request."));

    await review(TO, "0,1");
    await click("Confirmar envio");

    expect(onClose).not.toHaveBeenCalled();
    expect(button("Confirmar envio").disabled).toBe(false);
    expect(mocks.showToast).toHaveBeenLastCalledWith(
      expect.objectContaining({ title: "Transferência cancelada" }),
    );
  });

  it("does not offer to resend a transfer that may still go through", async () => {
    mocks.sendTransfer.mockRejectedValue(
      new Error("Transaction confirmation timed out."),
    );

    await review(TO, "0,1");
    await click("Confirmar envio");

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("blocks a second transfer while the first is being confirmed", async () => {
    let finish!: () => void;
    mocks.sendTransfer.mockReturnValue(
      new Promise((resolve) => {
        finish = () => resolve({ signature: "sig" });
      }),
    );
    await review(TO, "0,1");
    await click("Confirmar envio");

    act(() => rendered.root.render(<SendSolModal open={false} onClose={onClose} />));
    act(() => rendered.root.render(<SendSolModal open onClose={onClose} />));
    await review(TO, "0,1");

    expect(button("Enviando...").disabled).toBe(true);
    await act(async () => finish());
    expect(mocks.sendTransfer).toHaveBeenCalledTimes(1);
  });
});
