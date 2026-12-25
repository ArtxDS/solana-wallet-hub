import type { Viewport } from "next";
import { MobileSearchPage } from "@/features/search-dropover/MobileSearchPage";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  interactiveWidget: "overlays-content",
};

export default function SearchPage() {
  return <MobileSearchPage />;
}
