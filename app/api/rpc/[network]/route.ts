import { isSolanaNetwork } from "@/lib/solana/config";
import { consumeLocalLimit, RATE_LIMIT_MESSAGE } from "@/services/rate-limit";
import {
  countRpcCalls,
  forwardRpc,
  parseRpcBody,
} from "@/services/solana/rpc-proxy";
import { jsonError } from "@/utils/http-response";
import { createRequestLogger } from "@/utils/request-logging";

const RPC_LIMIT = { name: "rpc", limit: 300, windowSeconds: 60 };

export async function POST(
  request: Request,
  { params }: { params: Promise<{ network: string }> },
) {
  const { network } = await params;
  if (!isSolanaNetwork(network)) return jsonError("Rede inválida.", 404);

  const body = parseRpcBody(await request.text());
  if (!body) return jsonError("Requisição RPC inválida.", 400);

  if (!consumeLocalLimit(request, RPC_LIMIT, countRpcCalls(body))) {
    return jsonError(RATE_LIMIT_MESSAGE, 429);
  }

  const logger = createRequestLogger("rpc.request");
  try {
    const upstream = await forwardRpc(network, body);
    if (upstream.ok) {
      return new Response(upstream.body, {
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
        },
      });
    }

    const status = upstream.status === 429 ? 429 : 502;
    return logger.finish(
      jsonError(
        status === 429 ? RATE_LIMIT_MESSAGE : "A rede Solana está indisponível.",
        status,
      ),
      status,
      { upstreamStatus: upstream.status },
    );
  } catch {
    return logger.finish(jsonError("A rede Solana está indisponível.", 502), 502);
  }
}
