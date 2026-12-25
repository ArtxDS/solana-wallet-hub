import type { z } from "zod";
import type { AssistantContext } from "../schemas";

export type AssistantToolRuntime = {
  requestIp?: string;
  signal?: AbortSignal;
};

export type AssistantToolHandler = (
  raw: unknown,
  context: AssistantContext,
  runtime: AssistantToolRuntime,
) => Promise<unknown>;

export type AssistantToolRegistration = {
  name: string;
  description: string;
  inputSchema: z.ZodTypeAny;
  handler: AssistantToolHandler;
};
