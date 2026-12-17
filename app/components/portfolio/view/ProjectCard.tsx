import { FiArrowUpRight } from "react-icons/fi";
import type {
  GuideReturnResolutionStatus,
  PublicPortfolioProject,
  ResolvedGroupShowcaseProject,
  ResolvedGuideReturn,
} from "types/portfolioTypes";
import {
  GalleryActionLink,
  GalleryActions,
  GalleryItemContent,
  GalleryItemDescription,
  GalleryItemTitle,
  GalleryTopicMore,
  GalleryTopicPopover,
  GalleryTopicTag,
  GalleryTopicTags,
} from "app/components/gallery/styles";
import {
  DescriptionHover,
  DescriptionPopover,
  ProjectCardContainer,
  ProjectImage,
  ProjectDragHandle,
  ProjectPlaceholder,
  ProjectSourceBadge,
  ProjectTitleRow,
  ProjectMemberNames,
} from "./Style";
import type { DragEvent, PointerEvent } from "react";
import { isValidProjectLink } from "utils/portfolio/projectLink";

const MAX_DESCRIPTION_LENGTH = 150;
const MAX_VISIBLE_TECHNOLOGIES = 3;

const GitHubIcon = () => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.08c-3.1.68-3.76-1.32-3.76-1.32-.5-1.3-1.24-1.65-1.24-1.65-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15 1 1.7 2.62 1.21 3.26.93.1-.72.39-1.21.71-1.49-2.48-.28-5.09-1.24-5.09-5.52 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.05 1.15a10.6 10.6 0 0 1 5.55 0c2.11-1.45 3.05-1.15 3.05-1.15.61 1.54.23 2.68.11 2.96.72.78 1.15 1.78 1.15 3 0 4.29-2.62 5.24-5.11 5.52.4.35.76 1.03.76 2.08v3.07c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z" />
  </svg>
);

const shorten = (text: string): string =>
  `${text.slice(0, MAX_DESCRIPTION_LENGTH).replace(/\s+\S*$/, "")}…`;

const validProjectLinkOrEmpty = (value?: string): string => {
  const trimmed = value?.trim() ?? "";
  return isValidProjectLink(trimmed) ? trimmed : "";
};

type Props = {
  project: PublicPortfolioProject;
  resolvedReturns?: Record<string, ResolvedGuideReturn>;
  resolvedShowcaseProjects?: Record<string, ResolvedGroupShowcaseProject>;
  guideReturnResolution?: GuideReturnResolutionStatus;
  showcaseProjectResolution?: GuideReturnResolutionStatus;
  onDragStartProject?: () => void;
  onDragEndProject?: () => void;
  onDragOverProject?: (event: DragEvent<HTMLElement>) => void;
  onDropProject?: () => void;
  onPointerDownProject?: (event: PointerEvent<HTMLElement>) => void;
  onPointerMoveProject?: (event: PointerEvent<HTMLElement>) => void;
  onPointerUpProject?: (event: PointerEvent<HTMLElement>) => void;
  onPointerCancelProject?: (event: PointerEvent<HTMLElement>) => void;
};

export const ProjectCard = ({
  project,
  resolvedReturns,
  resolvedShowcaseProjects,
  guideReturnResolution,
  showcaseProjectResolution,
  onDragStartProject,
  onDragEndProject,
  onDragOverProject,
  onDropProject,
  onPointerDownProject,
  onPointerMoveProject,
  onPointerUpProject,
  onPointerCancelProject,
}: Props) => {
  const isGuideReturn = project.source === "guideReturn";
  const isGroupShowcase = project.source === "groupShowcase";
  const resolvedReturn = isGuideReturn
    ? resolvedReturns?.[project.id]
    : undefined;
  const resolvedShowcaseProject = isGroupShowcase
    ? resolvedShowcaseProjects?.[project.id]
    : undefined;
  const details =
    project.source === "guideReturn"
      ? resolvedReturn
        ? {
            title: resolvedReturn.title,
            description: resolvedReturn.description,
            imageUrl: resolvedReturn.imageUrl,
            technologies: [],
            liveUrl: validProjectLinkOrEmpty(resolvedReturn.liveVersion),
            secondaryUrl: validProjectLinkOrEmpty(resolvedReturn.projectUrl),
            figmaUrl: "",
          }
        : null
      : project.source === "groupShowcase"
        ? resolvedShowcaseProject
          ? {
              title: resolvedShowcaseProject.title,
              description: resolvedShowcaseProject.description,
              imageUrl: resolvedShowcaseProject.imageUrl,
              technologies: [],
              liveUrl: validProjectLinkOrEmpty(resolvedShowcaseProject.liveUrl),
              secondaryUrl: validProjectLinkOrEmpty(
                resolvedShowcaseProject.githubUrl
              ),
              figmaUrl: validProjectLinkOrEmpty(
                resolvedShowcaseProject.figmaUrl
              ),
            }
          : null
      : {
          title: project.title,
          description: project.description,
          imageUrl: project.imageUrl,
          technologies: project.technologies,
          liveUrl: validProjectLinkOrEmpty(project.liveUrl),
          secondaryUrl: validProjectLinkOrEmpty(project.githubUrl),
          figmaUrl: validProjectLinkOrEmpty(project.figmaUrl),
        };

  const dragHandle = onDragStartProject ? (
    <ProjectDragHandle
      type="button"
      draggable={true}
      onDragStart={(event) => {
        event.dataTransfer.setData("text/plain", project.id);
        event.dataTransfer.effectAllowed = "move";
        onDragStartProject();
      }}
      onDragEnd={onDragEndProject}
      onPointerDown={onPointerDownProject}
      onPointerMove={onPointerMoveProject}
      onPointerUp={onPointerUpProject}
      onPointerCancel={onPointerCancelProject}
      style={{ touchAction: "none" }}
      aria-label={`Drag ${details?.title || "project"} to reorder`}
      title="Drag to reorder"
    >
      ⋮⋮
    </ProjectDragHandle>
  ) : null;

  if (!details) {
    const unavailableTitle =
      isGroupShowcase
        ? showcaseProjectResolution === "loading"
          ? "Loading group project…"
          : showcaseProjectResolution === "error"
            ? "Could not load group project"
            : "Group project unavailable"
        : guideReturnResolution === "loading"
          ? "Loading submitted project…"
          : guideReturnResolution === "error"
            ? "Could not load submitted project"
            : "Submitted project unavailable";
    const unavailableDescription =
      isGroupShowcase
        ? showcaseProjectResolution === "loading"
          ? "Loading showcase details…"
          : showcaseProjectResolution === "error"
            ? "See the message above for details."
            : "This group project is no longer available on the public showcase."
        : guideReturnResolution === "loading"
          ? "Loading submission details…"
          : guideReturnResolution === "error"
            ? "See the message above for details."
            : "This submitted project is currently unavailable.";

    return (
      <ProjectCardContainer
        data-reorder-id={onDragStartProject ? project.id : undefined}
        onDragOver={onDragOverProject}
        onDrop={onDropProject}
      >
        <GalleryItemContent>
          {dragHandle}
          <GalleryItemTitle>{unavailableTitle}</GalleryItemTitle>
          <GalleryItemDescription
            role={guideReturnResolution === "loading" ? "status" : undefined}
          >
            {unavailableDescription}
          </GalleryItemDescription>
        </GalleryItemContent>
      </ProjectCardContainer>
    );
  }

  const {
    title,
    description,
    imageUrl,
    technologies,
    liveUrl,
    secondaryUrl,
    figmaUrl,
  } = details;
  const hasMultipleLinks =
    [liveUrl, secondaryUrl, figmaUrl].filter(Boolean).length > 1;
  const isLong = description.length > MAX_DESCRIPTION_LENGTH;
  const visibleTechnologies = technologies.slice(0, MAX_VISIBLE_TECHNOLOGIES);
  const hiddenTechnologies = technologies.slice(MAX_VISIBLE_TECHNOLOGIES);

  return (
    <ProjectCardContainer
      data-reorder-id={onDragStartProject ? project.id : undefined}
      onDragOver={onDragOverProject}
      onDrop={onDropProject}
    >
      {imageUrl ? (
        <ProjectImage>
          {/* eslint-disable-next-line @next/next/no-img-element -- students host project images anywhere */}
          <img src={imageUrl} alt={`Screenshot of ${title}`} loading="lazy" />
        </ProjectImage>
      ) : (
        <ProjectPlaceholder aria-hidden="true">[ Project image ]</ProjectPlaceholder>
      )}
      <GalleryItemContent>
        {dragHandle}
        {isGroupShowcase ? (
          <ProjectTitleRow>
            <GalleryItemTitle>{title}</GalleryItemTitle>
            <ProjectSourceBadge>Group project</ProjectSourceBadge>
          </ProjectTitleRow>
        ) : (
          <GalleryItemTitle>{title}</GalleryItemTitle>
        )}
        {isGroupShowcase &&
          resolvedShowcaseProject &&
          resolvedShowcaseProject.memberNames.length > 0 && (
            <ProjectMemberNames aria-label="Visible project team members">
              {resolvedShowcaseProject.memberNames.join(", ")}
            </ProjectMemberNames>
          )}
        {isLong ? (
          <DescriptionHover tabIndex={0}>
            <GalleryItemDescription aria-hidden="true">
              {shorten(description)}
            </GalleryItemDescription>
            <DescriptionPopover>{description}</DescriptionPopover>
          </DescriptionHover>
        ) : (
          <GalleryItemDescription>{description}</GalleryItemDescription>
        )}
        {technologies.length > 0 && (
          <GalleryTopicTags aria-label="Technologies">
            {visibleTechnologies.map((tech) => (
              <GalleryTopicTag key={tech}>{tech}</GalleryTopicTag>
            ))}
            {hiddenTechnologies.length > 0 && (
              <GalleryTopicMore
                tabIndex={0}
                aria-label={`${hiddenTechnologies.length} more technologies: ${hiddenTechnologies.join(", ")}`}
              >
                +{hiddenTechnologies.length}
                <GalleryTopicPopover aria-hidden="true">
                  {hiddenTechnologies.map((tech) => (
                    <GalleryTopicTag key={tech}>{tech}</GalleryTopicTag>
                  ))}
                </GalleryTopicPopover>
              </GalleryTopicMore>
            )}
          </GalleryTopicTags>
        )}
        {(liveUrl || secondaryUrl || figmaUrl) && (
          <GalleryActions $multiple={hasMultipleLinks}>
            {liveUrl && (
              <GalleryActionLink
                href={liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                $primary
                $multiple={hasMultipleLinks}
                $halfWidth={!hasMultipleLinks}
              >
                <FiArrowUpRight aria-hidden="true" size={18} />
                {isGuideReturn ? "Live version" : "Live page"}
              </GalleryActionLink>
            )}
            {secondaryUrl && (
              <GalleryActionLink
                href={secondaryUrl}
                target="_blank"
                rel="noopener noreferrer"
                $primary={false}
                $multiple={hasMultipleLinks}
                $halfWidth={!hasMultipleLinks}
              >
                {isGuideReturn ? (
                  <FiArrowUpRight aria-hidden="true" size={18} />
                ) : (
                  <GitHubIcon />
                )}
                {isGuideReturn ? "Project link" : "GitHub"}
              </GalleryActionLink>
            )}
            {figmaUrl && (
              <GalleryActionLink
                href={figmaUrl}
                target="_blank"
                rel="noopener noreferrer"
                $primary={false}
                $multiple={hasMultipleLinks}
                $halfWidth={!hasMultipleLinks}
              >
                Figma
              </GalleryActionLink>
            )}
          </GalleryActions>
        )}
        {isGroupShowcase && resolvedShowcaseProject?.showcaseUrl && (
          <GalleryActions $multiple={false}>
            <GalleryActionLink
              href={resolvedShowcaseProject.showcaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              $primary
              $multiple={false}
              $halfWidth
            >
              Vefskólinn showcase
            </GalleryActionLink>
          </GalleryActions>
        )}
      </GalleryItemContent>
    </ProjectCardContainer>
  );
};
