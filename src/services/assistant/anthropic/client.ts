import Anthropic from "@anthropic-ai/sdk";

export type AssistantProviderConfig = {
  provider: "anthropic" | "openrouter";
  apiKey: string;
  model: string;
};

const RETIRED_MODELS = new Set([
  "claude-3-5-haiku-20241022",
  "claude-3-5-sonnet-20241022",
  "claude-3-5-sonnet-20240620",
  "claude-3-opus-20240229",
  "claude-3-sonnet-20240229",
  "claude-3-haiku-20240307",
]);

function isToolCapableModel(model: string): boolean {
  if (model.startsWith("openrouter/")) return false;
  return !RETIRED_MODELS.has(model);
}


export const OPENROUTER_FALLBACK_MODELS = [
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "baidu/ernie-5.5-flash-preview:free",
  "nvidia/nemotron-3.5-lightning:free",
];

export function getAssistantProviderConfig(): AssistantProviderConfig | null {
  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
  if (openRouterKey) {
    const model = process.env.OPENROUTER_MODEL?.trim();
    if (!model || !isToolCapableModel(model)) return null;
    return { provider: "openrouter", apiKey: openRouterKey, model };
  }

  const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim();
  const model = process.env.ASSISTANT_MODEL?.trim();
  if (!anthropicKey || !model || !isToolCapableModel(model)) return null;
  return { provider: "anthropic", apiKey: anthropicKey, model };
}

export function getAssistantModelCandidates(): AssistantProviderConfig[] {
  const primary = getAssistantProviderConfig();
  if (!primary) return [];

  if (primary.provider !== "openrouter") return [primary];

  const models = [primary.model, ...OPENROUTER_FALLBACK_MODELS].filter(
    (model, index, list) => list.indexOf(model) === index,
  );

  return models.map((model) => ({ ...primary, model }));
}

export function createAssistantClient(
  config: AssistantProviderConfig | null = getAssistantProviderConfig(),
): Anthropic {
  if (!config) throw new Error("Assistant provider is not configured.");
  if (config.provider === "openrouter") {
    return new Anthropic({ authToken: config.apiKey, baseURL: "https://openrouter.ai/api" });
  }
  return new Anthropic({ apiKey: config.apiKey });
}
