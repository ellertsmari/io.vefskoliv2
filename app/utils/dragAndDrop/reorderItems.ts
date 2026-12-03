export function reorderItems<T extends { id: string }>(
  items: T[],
  draggedId: string,
  targetId: string
): T[] {
  const fromIndex = items.findIndex(
    (item) => item.id === draggedId
  );

  const toIndex = items.findIndex(
    (item) => item.id === targetId
  );

  if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) {
    return items;
  }

  const reordered = [...items];
  const [movedItem] = reordered.splice(fromIndex, 1);

  reordered.splice(toIndex, 0, movedItem);

  return reordered;
}