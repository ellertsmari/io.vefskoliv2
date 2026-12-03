
"use client";

import { useRef } from "react";
import type { DragEvent } from "react";

export function useDragAndDrop(
  onReorder: (draggedId: string, targetId: string) => void
) {
  const draggedId = useRef<string | null>(null);

  const handleDragStart = (id: string) => {
    draggedId.current = id;
  };

  const handleDragOver = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
  };
  
  const handleDrop = (targetId: string) => {
    const sourceId = draggedId.current;

    if (sourceId !== null && sourceId !== targetId) {
      onReorder(sourceId, targetId);
    }

    draggedId.current = null;
  };

  const handleDragEnd = () => {
    draggedId.current = null;
  };

  return {
    draggedId,
    handleDragStart,
    handleDragOver,
    handleDrop,
    handleDragEnd,
  };
}
