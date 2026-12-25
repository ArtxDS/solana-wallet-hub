// @vitest-environment node
import { afterEach, describe, expect, it } from "vitest";
import { getAssistantProviderConfig } from "@/services/assistant/anthropic/client";

describe("assistant provider configuration", () => {
  const originalEnv = process.env;

  afterEach(() => {
    process.env = originalEnv;
  });

  it("returns null when no provider credentials are configured", () => {
    process.env = { ...originalEnv };
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;

    expect(getAssistantProviderConfig()).toBeNull();
  });

  it("requires an explicit OpenRouter model and does not fall back to Anthropic", () => {
    process.env = { ...originalEnv };
    process.env.OPENROUTER_API_KEY = "openrouter-key";
    process.env.ANTHROPIC_API_KEY = "anthropic-key";
    process.env.ASSISTANT_MODEL = "claude-sonnet-4-5-20250929";
    delete process.env.OPENROUTER_MODEL;

    expect(getAssistantProviderConfig()).toBeNull();
  });

  it("rejects the unpredictable OpenRouter router model", () => {
    process.env = { ...originalEnv };
    process.env.OPENROUTER_API_KEY = "openrouter-key";
    process.env.OPENROUTER_MODEL = "openrouter/free";

    expect(getAssistantProviderConfig()).toBeNull();
  });

  it("accepts an explicitly configured OpenRouter tool-capable model", () => {
    process.env = { ...originalEnv };
    process.env.OPENROUTER_API_KEY = "openrouter-key";
    process.env.OPENROUTER_MODEL = "anthropic/claude-sonnet-4.5";

    expect(getAssistantProviderConfig()).toEqual({
      provider: "openrouter",
      apiKey: "openrouter-key",
      model: "anthropic/claude-sonnet-4.5",
    });
  });

  it("rejects the retired Anthropic model", () => {
    process.env = { ...originalEnv };
    delete process.env.OPENROUTER_API_KEY;
    process.env.ANTHROPIC_API_KEY = "anthropic-key";
    process.env.ASSISTANT_MODEL = "claude-3-5-haiku-20241022";

    expect(getAssistantProviderConfig()).toBeNull();
  });

  it("accepts an explicitly configured Anthropic tool-capable model", () => {
    process.env = { ...originalEnv };
    delete process.env.OPENROUTER_API_KEY;
    process.env.ANTHROPIC_API_KEY = "anthropic-key";
    process.env.ASSISTANT_MODEL = "claude-sonnet-4-5-20250929";

    expect(getAssistantProviderConfig()).toEqual({
      provider: "anthropic",
      apiKey: "anthropic-key",
      model: "claude-sonnet-4-5-20250929",
    });
  });
});
