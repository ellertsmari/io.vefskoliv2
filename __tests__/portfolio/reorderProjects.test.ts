
import { reorderProjects } from "../../app/LMS/portfolio/builder/reorderProjects";
import type { PortfolioProject } from "../../types/portfolioTypes";

describe("reorderProjects", () => {
  test("moves a project to a new position", () => {
    const projects: PortfolioProject[] = [
      {
        id: "a",
        title: "Project A",
        description: "",
        imageUrl: null,
        technologies: [],
      },
      {
        id: "b",
        title: "Project B",
        description: "",
        imageUrl: null,
        technologies: [],
      },
      {
        id: "c",
        title: "Project C",
        description: "",
        imageUrl: null,
        technologies: [],
      },
    ];

    const result = reorderProjects(projects, "c", "a");

    expect(result.map((project) => project.id)).toEqual([
      "c",
      "a",
      "b",
    ]);
  });

  test("keeps the original order when a project is not found", () => {
    const projects: PortfolioProject[] = [
      {
        id: "a",
        title: "Project A",
        description: "",
        imageUrl: null,
        technologies: [],
      },
    ];

    const result = reorderProjects(projects, "missing", "a");

    expect(result).toEqual(projects);
  });
});
