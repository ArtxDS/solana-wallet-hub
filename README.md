# Solana Wallet Hub

Web application to connect a Solana wallet, track balance and transaction history, and switch between Devnet and Mainnet. Portfolio project.

## Features

- Solana wallet connection
  SOL transfers between wallets
- SOL balance for the connected wallet
- Transaction history
- Network switching between Devnet and Mainnet
- First-visit questions (experience, network and first goal), with a guided tour of each area for beginners
- Built-in Devnet SOL faucet (`POST /api/faucet`), with a wallet signature, an 8h cooldown per address, a limit of 3 requests per hour per IP, and 0.08 SOL sent per request

## Stack

- Next.js (App Router) and TypeScript
- Solana Web3.js
- Helius (RPC)
- Upstash Redis and Upstash Ratelimit
- Vitest with jsdom and @vitejs/plugin-react

## Setup

Copy `.env.example` to `.env.local`, fill in the variables, then run `npm install` and `npm run dev`.

## Documentation

- [docs/assistant-server.md](./docs/assistant-server.md) — assistant server architecture and security limits
- [docs/search-dropover-design-system.md](./docs/search-dropover-design-system.md) — search dropover specification
- [tests/README.md](./tests/README.md) — test layout, conventions and support modules

## Tests

The suite lives in `tests/` and is split by test level:

- `tests/unit` — pure logic, no I/O (Node environment)
- `tests/integration` — services and API routes with the external systems mocked (Node environment)
- `tests/components` — React rendering (jsdom environment)
- `tests/support` — shared setup, mocks, fixtures and factories

```bash
npm test                  # runs every project
npm run test:unit
npm run test:integration
npm run test:components
npm run test:watch
```

Aliases available in tests: `@/` for `src/`, `@app/` for `app/` and `@tests/` for `tests/`.

