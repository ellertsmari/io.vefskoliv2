import { reorderItems } from "../../app/utils/dragAndDrop/reorderItems";

describe("reorderItems", () => {
  test("can reorder lessons, not just projects", () => {
    const lessons = [
      { id: "lesson-1", title: "HTML" },
      { id: "lesson-2", title: "CSS" },
      { id: "lesson-3", title: "React" },
    ];

    const result = reorderItems(lessons, "lesson-3", "lesson-1");

    expect(result.map((lesson) => lesson.id)).toEqual([
      "lesson-3",
      "lesson-1",
      "lesson-2",
    ]);
  });

  test("keeps the original order when an item is not found", () => {
  const items = [
    { id: "a", title: "Item A" },
    { id: "b", title: "Item B" },
  ];

  const result = reorderItems(items, "missing", "a");

  expect(result).toEqual(items);
});
});