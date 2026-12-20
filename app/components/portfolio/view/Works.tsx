"use client";

import type {
  GuideReturnResolutionStatus,
  PublicPortfolioProject,
  ResolvedGroupShowcaseProject,
  ResolvedGuideReturn,
} from "types/portfolioTypes";
import { useDragAndDrop } from "../../../utils/dragAndDrop/useDragAndDrop";
import { ProjectCard } from "./ProjectCard";
import { WorksGrid, WorksHeading, WorksSection } from "./Style";

/* The builder allows up to six projects. Columns are picked so that no row
   is left half-empty: 2 and 4 projects make 2 columns, 3, 5 and 6 make 3,
   and a single project gets one wide card. */
const columnsFor = (count: number): 1 | 2 | 3 => {
  if (count === 1) return 1;
  if (count === 2 || count === 4) return 2;
  return 3;
};

type Props = {
  projects: PublicPortfolioProject[];
  resolvedReturns?: Record<string, ResolvedGuideReturn>;
  resolvedShowcaseProjects?: Record<string, ResolvedGroupShowcaseProject>;
  onReorderProjects?: (draggedId: string, targetId: string) => void;
  guideReturnResolution?: GuideReturnResolutionStatus;
  showcaseProjectResolution?: GuideReturnResolutionStatus;
};

export const Works = ({
  projects,
  resolvedReturns,
  resolvedShowcaseProjects,
  onReorderProjects,
  guideReturnResolution,
  showcaseProjectResolution,
}: Props) => {
  const {
    handleDragStart,
    handleDragOver,
    handleDrop,
    handleDragEnd,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handlePointerCancel,
  } = useDragAndDrop(onReorderProjects ?? (() => {}));

  if (projects.length === 0) return null;

  return (
    <WorksSection aria-labelledby="works-heading">
      <WorksHeading id="works-heading">Projects I&apos;m proud of:</WorksHeading>
      <WorksGrid $columns={columnsFor(projects.length)}>
        {projects.map((project) => (
          <ProjectCard
            key={project.id}
            project={project}
            resolvedReturns={resolvedReturns}
            resolvedShowcaseProjects={resolvedShowcaseProjects}
            guideReturnResolution={guideReturnResolution}
            showcaseProjectResolution={showcaseProjectResolution}
            onDragStartProject={
              onReorderProjects
                ? () => handleDragStart(project.id)
                : undefined
            }
            onDragEndProject={onReorderProjects ? handleDragEnd : undefined}
            onDragOverProject={onReorderProjects ? handleDragOver : undefined}
            onDropProject={
              onReorderProjects ? () => handleDrop(project.id) : undefined
            }
            onPointerDownProject={
              onReorderProjects
                ? (event) => handlePointerDown(project.id, event)
                : undefined
            }
            onPointerMoveProject={
              onReorderProjects ? handlePointerMove : undefined
            }
            onPointerUpProject={
              onReorderProjects ? handlePointerUp : undefined
            }
            onPointerCancelProject={
              onReorderProjects ? handlePointerCancel : undefined
            }
          />
        ))}
      </WorksGrid>
    </WorksSection>
  );
};
