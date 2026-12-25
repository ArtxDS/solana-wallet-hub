import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { NftVariant } from "@/features/search-dropover/variants/NftVariant";
import { renderWithProviders } from "@tests/support/render";

const MINT = "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263";
const TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";

const mocks = vi.hoisted(() => ({
  getAccountInfo: vi.fn(),
  getTokenLargestAccounts: vi.fn(),
  getParsedAccountInfo: vi.fn(),
  fetch: vi.fn(),
}));

vi.mock("@solana/wallet-adapter-react", () => ({
  useConnection: () => ({
    connection: {
      getAccountInfo: mocks.getAccountInfo,
      getTokenLargestAccounts: mocks.getTokenLargestAccounts,
      getParsedAccountInfo: mocks.getParsedAccountInfo,
    },
  }),
  useWallet: () => ({ publicKey: null }),
}));

vi.mock("@/providers/SolanaProvider", () => ({
  useSolanaNetwork: () => ({ network: "mainnet-beta", networkLabel: "Mainnet", isMainnet: true }),
}));

function mintAccount() {
  const data = new Uint8Array(82);
  data.set([1, 0, 0, 0], 0);
  data.set([0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 4);
  data.set([1, 0, 0, 0, 0, 0, 0, 0], 36);
  data[44] = 0;
  return data;
}

function dasPayload() {
  return {
    result: {
      interface: "FungibleToken",
      id: MINT,
      content: { metadata: { name: "Mad Lads #4812" } },
      token_info: { symbol: "MADLADS", decimals: 0, supply: 1 },
    },
  };
}

function mockFetch({
  listings = [],
  computed = { rank: null, total: null },
}: {
  listings?: unknown;
  computed?: unknown;
} = {}) {
  mocks.fetch.mockImplementation(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("api-mainnet.magiceden.dev")) {
      return { ok: true, status: 200, json: async () => listings };
    }
    if (url.includes("/api/nft/rarity")) {
      return { ok: true, status: 200, json: async () => computed };
    }
    return { ok: true, status: 200, json: async () => dasPayload() };
  });
}

async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
}

function rarityBadge(container: HTMLElement) {
  return Array.from(container.querySelectorAll(".wk-badge")).find((badge) =>
    badge.textContent?.includes("Raridade"),
  );
}

describe("NftVariant", () => {
  let unmount: () => void;
  let container: HTMLElement;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", mocks.fetch);
    mocks.getAccountInfo.mockResolvedValue({
      owner: { toBase58: () => TOKEN_PROGRAM },
      executable: false,
      data: mintAccount(),
    });
    mocks.getTokenLargestAccounts.mockResolvedValue({ value: [] });
    mockFetch();
  });

  afterEach(() => {
    unmount?.();
  });

  const renderVariant = () => {
    const rendered = renderWithProviders(
      <NftVariant query={MINT} onBack={() => undefined} />,
    );
    container = rendered.container;
    unmount = rendered.unmount;
  };

  it("resolves the mint from the token account", async () => {
    await act(async () => {
      renderVariant();
    });
    await settle();

    expect(container.textContent).toContain("Mad Lads #4812");
    expect(container.textContent).not.toContain(
      "Conta não encontrada ou não é um mint de token na rede Mainnet.",
    );
  });

  it("shows the not found state when the account is not a token mint", async () => {
    mocks.getAccountInfo.mockResolvedValue({
      owner: { toBase58: () => "11111111111111111111111111111111" },
      executable: false,
      data: new Uint8Array(0),
    });
    mocks.fetch.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("api-mainnet.magiceden.dev")) {
        return { ok: true, status: 200, json: async () => [] };
      }
      if (url.includes("/api/nft/rarity")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ rank: null, total: null }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ error: { message: "not found" } }),
      };
    });

    await act(async () => {
      renderVariant();
    });
    await settle();

    expect(container.textContent).toContain(
      "Conta não encontrada ou não é um mint de token na rede Mainnet.",
    );
  });

  it("shows the Magic Eden rank and source", async () => {
    mockFetch({
      listings: [
        {
          tokenMint: MINT,
          rarity: { meInstant: { rank: 8422 } },
        },
      ],
    });

    await act(async () => {
      renderVariant();
    });
    await settle();

    expect(container.textContent).toContain("Raridade #8.422 · ME");
  });

  it("shows the computed fallback with its source and total", async () => {
    mockFetch({
      computed: { rank: 8417, total: 9968 },
    });

    await act(async () => {
      renderVariant();
    });
    await settle();

    expect(container.textContent).toContain(
      "Raridade #8.417",
    );
    expect(rarityBadge(container)?.getAttribute("title")).toBe(
      "Rank 8.417 de 9.968 (Estatística calculada)",
    );
  });
});
