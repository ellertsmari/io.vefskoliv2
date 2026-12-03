
import type { PortfolioProject } from "types/portfolioTypes";

export function reorderProjects(
  projects: PortfolioProject[],
  draggedId: string,
  targetId: string
): PortfolioProject[] {
  const fromIndex = projects.findIndex(
    (project) => project.id === draggedId
  );

  const toIndex = projects.findIndex(
    (project) => project.id === targetId
  );

  if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) {
    return projects;
  }

  const reordered = [...projects];

  const [movedProject] = reordered.splice(fromIndex, 1);

  reordered.splice(toIndex, 0, movedProject);

  return reordered;
}
