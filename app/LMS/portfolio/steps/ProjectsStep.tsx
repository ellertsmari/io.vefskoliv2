"use client";

import { useEffect, useState, type PointerEvent } from "react";
import { ImageUploadField } from "UIcomponents/imageUpload/ImageUploadField";
import { getMyGuideReturns } from "serverActions/portfolio/getMyGuideReturns";
import type { StudentGuideReturn } from "serverActions/portfolio/guideReturns";
import type {
  CustomPortfolioProject,
  GuideReturnPortfolioProject,
  PortfolioProject,
} from "types/portfolioTypes";
import { useDragAndDrop } from "../../../utils/dragAndDrop/useDragAndDrop";
import { isValidProjectLink } from "utils/portfolio/projectLink";
import styles from "./ProjectsStep.module.css";
import SubmissionPicker from "./SubmissionPicker";

type ProjectsStepProps = {
  projects: PortfolioProject[];
  addProject: (project?: PortfolioProject) => void;
  updateProject: (id: string, project: PortfolioProject) => void;
  removeProject: (id: string) => void;
  reorderProject: (draggedId: string, targetId: string) => void;
};

export default function ProjectsStep({
  projects,
  addProject,
  updateProject,
  removeProject,
  reorderProject,
}: ProjectsStepProps) {
  const [guideReturns, setGuideReturns] = useState<StudentGuideReturn[]>([]);
  const [isLoadingReturns, setIsLoadingReturns] = useState(true);
  const [returnsError, setReturnsError] = useState<string | null>(null);
  const {
    handleDragStart,
    handleDragOver,
    handleDrop,
    handleDragEnd,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handlePointerCancel,
  } = useDragAndDrop(reorderProject);

  useEffect(() => {
    let active = true;

    getMyGuideReturns()
      .then((result) => {
        if (!active) return;
        if (!result.success) {
          setReturnsError(result.message);
          return;
        }
        setGuideReturns(result.data);
      })
      .catch((error: unknown) => {
        console.error("Could not load submitted projects:", error);
        if (active) {
          setReturnsError("Could not load your submitted projects.");
        }
      })
      .finally(() => {
        if (active) setIsLoadingReturns(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const submissionsById = new Map(
    guideReturns.map((submission) => [submission.id, submission])
  );

  return (
    <form className={styles.form} onSubmit={(event) => event.preventDefault()}>
      <SubmissionPicker
        submissions={guideReturns}
        projects={projects}
        isLoading={isLoadingReturns}
        error={returnsError}
        onAdd={(returnId) => {
          addProject({
            id: crypto.randomUUID(),
            source: "guideReturn",
            returnId,
          });
        }}
      />

      <section
        className={styles.customProjects}
        aria-labelledby="portfolio-projects-title"
      >
        <div className={styles.customProjectsHeading}>
          <h2 id="portfolio-projects-title">Projects in your portfolio</h2>
        </div>
        <div
          className={styles.projectsList}
          onDragOver={handleDragOver}
        >
          {projects.map((project, index) =>
            project.source === "guideReturn" ? (
              <GuideReturnProjectCard
                key={project.id}
                project={project}
                submission={submissionsById.get(project.returnId)}
                isLoading={isLoadingReturns}
                hasError={returnsError !== null}
                index={index}
                removeProject={removeProject}
                handleDragStart={handleDragStart}
                handleDrop={handleDrop}
                handleDragEnd={handleDragEnd}
                handlePointerDown={handlePointerDown}
                handlePointerMove={handlePointerMove}
                handlePointerUp={handlePointerUp}
                handlePointerCancel={handlePointerCancel}
              />
            ) : (
              <ProjectEditor
                key={project.id}
                project={project}
                index={index}
                updateProject={updateProject}
                removeProject={removeProject}
                handleDragStart={handleDragStart}
                handleDrop={handleDrop}
                handleDragEnd={handleDragEnd}
                handlePointerDown={handlePointerDown}
                handlePointerMove={handlePointerMove}
                handlePointerUp={handlePointerUp}
                handlePointerCancel={handlePointerCancel}
              />
            )
          )}
        </div>

        {projects.length < 6 && (
          <button
            type="button"
            onClick={() => addProject()}
            className={styles.addProjectButton}
          >
            + Add your own project
          </button>
        )}

        {projects.length === 6 && (
          <p className={styles.maxProjects}>Maximum 6 projects reached</p>
        )}
      </section>
    </form>
  );
}

type ProjectEditorProps = {
  project: CustomPortfolioProject;
  index: number;
  updateProject: ProjectsStepProps["updateProject"];
  removeProject: ProjectsStepProps["removeProject"];
  handleDragStart: (id: string) => void;
  handleDrop: (targetId: string) => void;
  handleDragEnd: () => void;
  handlePointerDown: (
    id: string,
    event: PointerEvent<HTMLElement>
  ) => void;
  handlePointerMove: (event: PointerEvent<HTMLElement>) => void;
  handlePointerUp: (event: PointerEvent<HTMLElement>) => void;
  handlePointerCancel: (event: PointerEvent<HTMLElement>) => void;
};

type ProjectOrderProps = Pick<
  ProjectEditorProps,
  | "handleDragStart"
  | "handleDrop"
  | "handleDragEnd"
  | "handlePointerDown"
  | "handlePointerMove"
  | "handlePointerUp"
  | "handlePointerCancel"
>;

type GuideReturnProjectCardProps = ProjectOrderProps & {
  project: GuideReturnPortfolioProject;
  submission?: StudentGuideReturn;
  isLoading: boolean;
  hasError: boolean;
  index: number;
  removeProject: ProjectsStepProps["removeProject"];
};

function GuideReturnProjectCard({
  project,
  submission,
  isLoading,
  hasError,
  index,
  removeProject,
  handleDragStart,
  handleDrop,
  handleDragEnd,
  handlePointerDown,
  handlePointerMove,
  handlePointerUp,
  handlePointerCancel,
}: GuideReturnProjectCardProps) {
  const title =
    submission?.projectName ??
    (isLoading
      ? "Loading submitted project…"
      : hasError
        ? "Could not verify submitted project"
        : "Submitted project unavailable");

  return (
    <article
      className={styles.projectCard}
      data-reorder-id={project.id}
      onDrop={() => handleDrop(project.id)}
      onDragEnd={handleDragEnd}
    >
      <div className={styles.projectHeader}>
        <span className={styles.projectNumber}>
          {String(index + 1).padStart(2, "0")}
        </span>
        <button
          type="button"
          className={styles.dragHandle}
          draggable={true}
          onDragStart={(event) => {
            event.dataTransfer.setData("text/plain", project.id);
            event.dataTransfer.effectAllowed = "move";
            handleDragStart(project.id);
          }}
          onDragEnd={handleDragEnd}
          onPointerDown={(event) => handlePointerDown(project.id, event)}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          style={{ touchAction: "none" }}
          aria-label={`Drag ${title} to reorder`}
          title="Drag to reorder"
        >
          ⋮⋮
        </button>
        <button
          type="button"
          onClick={() => removeProject(project.id)}
          className={styles.deleteButton}
          aria-label={`Remove ${title}`}
        >
          Remove project
        </button>
      </div>

      <div className={styles.guideReturnDetails}>
        {submission?.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- guide submissions may use externally hosted images
          <img src={submission.imageUrl} alt="" />
        )}
        <div>
          <span className={styles.guideReturnType}>Course submission</span>
          <h3>{title}</h3>
          {submission && (
            <>
              {(submission.guideTitle || submission.moduleNumber) && (
                <p className={styles.submissionMetadata}>
                  {[
                    submission.guideTitle,
                    submission.moduleNumber
                      ? `Module ${submission.moduleNumber}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
              {submission.description && <p>{submission.description}</p>}
            </>
          )}
        </div>
      </div>
    </article>
  );
}

function ProjectEditor({
  project,
  index,
  updateProject: updateDraftProject,
  removeProject,
  handleDragStart,
  handleDrop,
  handleDragEnd,
  handlePointerDown,
  handlePointerMove,
  handlePointerUp,
  handlePointerCancel,
}: ProjectEditorProps) {
  const [newTechnology, setNewTechnology] = useState("");
  const liveUrlInvalid = !isValidProjectLink(project.liveUrl ?? "");
  const githubUrlInvalid = !isValidProjectLink(project.githubUrl ?? "");
  const figmaUrlInvalid = !isValidProjectLink(project.figmaUrl ?? "");

  const updateProject = <K extends keyof CustomPortfolioProject>(
    field: K,
    value: CustomPortfolioProject[K]
  ) => {
    updateDraftProject(project.id, { ...project, [field]: value });
  };

  const addTechnology = () => {
    const technology = newTechnology.trim();
    if (
      technology &&
      !project.technologies.some(
        (item) => item.toLowerCase() === technology.toLowerCase()
      )
    ) {
      updateProject("technologies", [...project.technologies, technology]);
      setNewTechnology("");
    }
  };

  const removeTechnology = (technology: string) => {
    updateProject(
      "technologies",
      project.technologies.filter((item) => item !== technology)
    );
  };

  return (
    <div
      className={styles.projectCard}
      data-reorder-id={project.id}
      onDrop={() => handleDrop(project.id)}
      onDragEnd={handleDragEnd}
    >
      <div className={styles.projectHeader}>
        <span className={styles.projectNumber}>
          {String(index + 1).padStart(2, "0")}
        </span>
        <button
          type="button"
          className={styles.dragHandle}
          draggable={true}
          onDragStart={(event) => {
            event.dataTransfer.setData("text/plain", project.id);
            event.dataTransfer.effectAllowed = "move";
            handleDragStart(project.id);
          }}
          onDragEnd={handleDragEnd}
          onPointerDown={(event) => handlePointerDown(project.id, event)}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          style={{ touchAction: "none" }}
          aria-label={`Drag ${project.title || "project"} to reorder`}
          title="Drag to reorder"
        >
          ⋮⋮
        </button>
        <button
          type="button"
          onClick={() => removeProject(project.id)}
          className={styles.deleteButton}
          aria-label={`Remove ${project.title || "project"}`}
        >
          Remove project
        </button>
      </div>
      <ImageUploadField
        id={`project-image-${project.id}`}
        prefix={`portfolio-project-${index}`}
        label="Project image"
        description="JPG or PNG · wide images work best"
        value={project.imageUrl || ""}
        onChange={(url) => updateProject("imageUrl", url || null)}
      />

      <label className={styles.field}>
        <span>Project title</span>
        <input
          value={project.title}
          onChange={(event) => updateProject("title", event.target.value)}
          placeholder="Name of your project"
        />
      </label>

      <label className={styles.field}>
        <span>Description</span>
        <textarea
          rows={3}
          value={project.description}
          onChange={(event) => updateProject("description", event.target.value)}
          placeholder="What did you build? What was your role?"
        />
      </label>

      <div className={styles.field}>
        <span>Technologies</span>
        <div className={styles.technologies}>
          {project.technologies.map((technology) => (
            <button
              type="button"
              key={technology}
              onClick={() => removeTechnology(technology)}
              className={styles.techTag}
              aria-label={`Remove ${technology}`}
            >
              {technology} ×
            </button>
          ))}
        </div>
        <div className={styles.techInput}>
          <input
            aria-label="New technology"
            value={newTechnology}
            onChange={(event) => setNewTechnology(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                addTechnology();
              }
            }}
            placeholder="React, TypeScript, etc."
          />
          <button
            type="button"
            onClick={addTechnology}
            className={styles.addButton}
          >
            + Add
          </button>
        </div>
      </div>

      <div className={styles.twoColumns}>
        <label className={styles.field}>
          <span>Live URL</span>
          <input
            type="url"
            value={project.liveUrl ?? ""}
            onChange={(event) => updateProject("liveUrl", event.target.value)}
            placeholder="https://project.com"
            aria-invalid={liveUrlInvalid}
            aria-describedby={liveUrlInvalid ? `project-${project.id}-live-error` : undefined}
          />
          {liveUrlInvalid && (
            <small id={`project-${project.id}-live-error`} className={styles.linkError}>
              Enter a valid link starting with http:// or https://.
            </small>
          )}
        </label>
        <label className={styles.field}>
          <span>GitHub link</span>
          <input
            type="url"
            value={project.githubUrl ?? ""}
            onChange={(event) => updateProject("githubUrl", event.target.value)}
            placeholder="https://github.com/user/repo"
            aria-invalid={githubUrlInvalid}
            aria-describedby={githubUrlInvalid ? `project-${project.id}-github-error` : undefined}
          />
          {githubUrlInvalid && (
            <small id={`project-${project.id}-github-error`} className={styles.linkError}>
              Enter a valid link starting with http:// or https://.
            </small>
          )}
        </label>
      </div>
      <label className={styles.field}>
        <span>Figma link</span>
        <input
          type="url"
          value={project.figmaUrl ?? ""}
          onChange={(e) => updateProject(project.id, "figmaUrl", e.target.value)}
          placeholder="https://www.figma.com/design/..."
          aria-invalid={figmaUrlInvalid}
          aria-describedby={figmaUrlInvalid ? `project-${project.id}-figma-error` : undefined}
        />
        {figmaUrlInvalid && (
          <small id={`project-${project.id}-figma-error`} className={styles.linkError}>
            Enter a valid link starting with http:// or https://.
          </small>
        )}
      </label>
    </div>
  );
}
