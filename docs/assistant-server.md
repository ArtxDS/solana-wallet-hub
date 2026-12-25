# Assistant server boundary

This directory contains server-only implementation for `/api/assistant`.

- `index.ts` owns request orchestration; the App Router handler should remain a thin delegate.
- `security/` owns the optional Upstash rate limit and best-effort credential detection. Request IP extraction lives in `src/utils/request-ip.ts` and cookie parsing in `src/utils/cookies.ts`.
- `anthropic/` owns provider client selection, widget-to-provider message conversion, and the system prompt.
- `tools/` owns provider-visible tool definitions, argument validation, and Solana operations. `types.ts` holds the shared tool contracts and `tool-runtime.ts` the network resolution plus the tool timeout/abort helpers. New tools must be added to both the definitions and dispatcher, and must never sign or send transfers.
- `streaming/` owns the NDJSON contract and the provider/tool iteration loop. `stream-events.ts` writes the events, `provider-turn.ts` runs the model fallback, `tool-execution.ts` runs a single tool call and `tool-proposals.ts` emits the confirmation widgets, `seed-warning.ts` answers the credential heuristic. Preserve event names, payload fields, ordering, and response headers when changing it.
- The HTTP response helper is shared at `src/utils/http-response.ts` and timeout helpers live in `src/utils/timeout.ts`.

Do not import this directory from client components. Keep credentials and Solana server modules behind the `server-only` entry point. There are no dependencies from this layer to React or UI modules.

Shared server infrastructure lives outside this directory: `src/services/redis.ts` owns the Upstash client, `src/services/rate-limit.ts` owns the per-IP limits of the public routes, `src/services/solana/wallet-auth.ts` and `wallet-session.ts` own the wallet signature check and its session cookie, `src/services/errors.ts` owns the HTTP aware error base class, and `src/utils/request-logging.ts` owns the request id plus the structured log line shared by every API route.

Security notes: Assistant request rate limiting is skipped when its Redis credentials are absent; faucet policy fails closed without Redis. The IP key trusts the first `x-forwarded-for` value (or `x-real-ip`), so deployment proxies must overwrite untrusted forwarding headers. Seed/private-key detection is a heuristic and is not a guarantee. Wallet context validation permits public read addresses but requires a time-bounded wallet signature for faucet and transfer proposals. A session signed for another wallet or network is ignored, so the tools ask for a new signature. Response cancellation aborts the Anthropic request, while `Promise.race` timeouts do not cancel RPC or faucet operations. Faucet dispatch is restricted to Devnet; transfer handling only returns a proposal. The faucet tool never dispatches funds: it returns a proposal and the client dispatches through `POST /api/faucet` only after the user confirms. That route checks the wallet signature (or the session it opened) again before paying, and keeps the cooldown when a payout could not be confirmed. Removing that confirmation step would be a separate API/UI security change.

RPC access: `src/services/solana/rpc-url.ts` is the only place that reads the provider URL (`SOLANA_RPC_URL`, `SOLANA_DEVNET_RPC_URL`). The browser goes through `POST /api/rpc/[network]`, which accepts only the methods listed in `src/services/solana/rpc-proxy.ts`; add a method there before using it in client code. The proxy has no WebSocket, so client code polls instead of subscribing.

SOL price: the browser reads `GET /api/price` and `GET /api/price/history?period=1D|7D|30D|1A`, never the providers. `src/services/market/sol-price.ts` asks Jupiter first and CoinGecko second, and `src/services/stale-cache.ts` keeps the answer in memory: one provider call per minute for the price and per five minutes for each history period, with the last known value served while the providers fail (10 minutes and 6 hours at most).

Useful validation commands from the repository root: `yarn test:unit`, `yarn test:integration`, `yarn test:components`, `yarn lint`, `yarn tsc --noEmit`, and `yarn build`. The assistant tests live in `tests/unit/services/assistant` and `tests/integration/api/assistant.route.test.ts`.
