
"use client";

import { useRef } from "react";
import type { DragEvent, PointerEvent } from "react";

export function useDragAndDrop(
  onReorder: (draggedId: string, targetId: string) => void
) {
  const draggedId = useRef<string | null>(null);
  const activePointerId = useRef<number | null>(null);
  const pointerTargetId = useRef<string | null>(null);
  const handleDragStart = (id: string) => {
    draggedId.current = id;
  };

  const handlePointerDown = (
  id: string,
  event: PointerEvent<HTMLElement>
    ) => {
    if (event.pointerType === "mouse") return;

    draggedId.current = id;
    activePointerId.current = event.pointerId;
    pointerTargetId.current = null;
    event.currentTarget.setPointerCapture(event.pointerId);
    };

    const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
  if (activePointerId.current !== event.pointerId) return;

  const element = document.elementFromPoint(
    event.clientX,
    event.clientY
  );

  const target = element?.closest<HTMLElement>("[data-reorder-id]");

  pointerTargetId.current = target?.dataset.reorderId ?? null;
};

 const handlePointerUp = (event: PointerEvent<HTMLElement>) => {
  if (activePointerId.current !== event.pointerId) return;

const sourceId = draggedId.current;

const element = document.elementFromPoint(
  event.clientX,
  event.clientY
);
const target = element?.closest<HTMLElement>("[data-reorder-id]");
pointerTargetId.current = target?.dataset.reorderId ?? null;

const targetId = pointerTargetId.current;


  if (sourceId !== null && targetId !== null && sourceId !== targetId) {
    onReorder(sourceId, targetId);
  }

    draggedId.current = null;
    activePointerId.current = null;
    pointerTargetId.current = null;
    };
    const handlePointerCancel = (event: PointerEvent<HTMLElement>) => {
  if (activePointerId.current !== event.pointerId) return;

  draggedId.current = null;
  activePointerId.current = null;
  pointerTargetId.current = null;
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
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handlePointerCancel,
    handleDragStart,
    handleDragOver,
    handleDrop,
    handleDragEnd,
    };
}
