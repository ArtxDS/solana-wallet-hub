"use client";

import { useAssistantSheetResize } from "./lib/useAssistantSheetResize";

type AssistantSheetHandleProps = {
  panelRef?: React.RefObject<HTMLDivElement | null>;
};

export function AssistantSheetHandle({ panelRef }: AssistantSheetHandleProps) {
  const handlers = useAssistantSheetResize({ panelRef });

  return (
    <button
      type="button"
      className="assistant-sheet-handle"
      aria-label="Redimensionar chat"
      title="Arraste para redimensionar · toque para expandir ou recolher"
      {...handlers}
    >
      <span aria-hidden="true" />
    </button>
  );
}
