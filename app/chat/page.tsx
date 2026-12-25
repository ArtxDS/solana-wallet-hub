import { ChatRoute } from "@/features/assistant/ChatRoute";
import type { Viewport } from "next";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  interactiveWidget: "resizes-content",
};

export default function ChatPage() {
  return <ChatRoute />;
}
