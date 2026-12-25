import { handleAssistantRequest } from "@/services/assistant";

export async function POST(request: Request): Promise<Response> {
  return handleAssistantRequest(request);
}
