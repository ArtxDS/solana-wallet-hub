import type { AssistantContext } from "../schemas";
import { executeRegisteredTool } from "./registry";
import type { AssistantToolRuntime } from "./types";

export type { AssistantToolRuntime } from "./types";

export async function executeTool(
  name: string,
  input: unknown,
  context: AssistantContext,
  runtime: AssistantToolRuntime = {},
): Promise<unknown> {
  return executeRegisteredTool(name, input, context, { ...runtime });
}
