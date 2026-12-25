# Tests

Every test lives in this folder, never next to the source file.

## Layout

```
tests/
├── unit/           pure logic, no I/O (Node environment)
├── integration/    services and API routes with external systems mocked (Node environment)
├── components/     React rendering (jsdom environment)
└── support/        setup, mocks, fixtures and factories shared by the suites
```

Each folder mirrors the source tree, so `tests/unit/services/assistant/streaming.test.ts`
covers `src/services/assistant/streaming/`.

## Conventions

- One file per unit under test, named in kebab-case: `<unit-name>.test.ts`.
- Imports always use the aliases: `@/` for `src/`, `@app/` for `app/` and `@tests/` for `tests/`.
- Never rely on relative paths to the source: they break as soon as a file moves.
- External systems (Upstash, Anthropic, the Solana RPC) are replaced through the
  doubles in `tests/support/mocks`, never with ad-hoc mocks inside a test file.
- Repeated data belongs to `tests/support/fixtures`.

## Support modules

| Module | Purpose |
| --- | --- |
| `support/setup.ts` | global setup: React `act` flag and console silencing |
| `support/env.ts` | `isolateEnv()` and `setEnv()` helpers for environment variables |
| `support/browser.ts` | `matchMedia` and `ResizeObserver` stubs for the DOM |
| `support/render.tsx` | `renderComponent()` and `renderWithProviders()` |
| `support/fixtures/*` | Solana addresses, seed phrase, signed wallet authorization, widget messages |
| `support/mocks/*` | Upstash and Anthropic doubles |

## Running

```bash
npm test                  # every project
npm run test:unit
npm run test:integration
npm run test:components
npm run test:watch
```

The projects are declared in `vitest.config.ts`: `unit` and `integration` run in the
Node environment, `components` run in jsdom. Use `@vitest-environment node` only when
a single file needs an environment different from its project.
