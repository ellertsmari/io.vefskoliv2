"use client";
import { useState, type PointerEvent } from "react";
import { ImageUploadField } from "UIcomponents/imageUpload/ImageUploadField";
import styles from "./ProjectsStep.module.css";
import type { PortfolioProject } from "types/portfolioTypes";
import { useDragAndDrop } from "../../../utils/dragAndDrop/useDragAndDrop";
import { isValidProjectLink } from "utils/portfolio/projectLink";

type ProjectsStepProps = {
  projects: PortfolioProject[];
  addProject: () => void;
  updateProject: (id: string, changes: Partial<PortfolioProject>) => void;
  removeProject: (id: string) => void;
  reorderProject: (draggedId: string, targetId: string) => void;
};

export default function ProjectsStep({
  projects,
  addProject,
  updateProject: updateDraftProject,
  removeProject,
  reorderProject,
}: ProjectsStepProps) {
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
  return (
    <form className={styles.form} onSubmit={(e) => e.preventDefault()}>
      <div 
      className={styles.projectsList}
      onDragOver={handleDragOver}
      >
        {projects.map((project, index) => (
          <ProjectCard
            key={project.id}
            project={project}
            index={index}
            updateProject={updateDraftProject}
            removeProject={removeProject}
            handleDragStart={handleDragStart}
            handleDrop={handleDrop}
            handleDragEnd={handleDragEnd}
            handlePointerDown={handlePointerDown}
            handlePointerMove={handlePointerMove}
            handlePointerUp={handlePointerUp}
            handlePointerCancel={handlePointerCancel}
          />
        ))}
      </div>

      {projects.length < 6 && (
        <button type="button" onClick={addProject} className={styles.addProjectButton}>
          + Add Project
        </button>
      )}

      {projects.length === 6 && (
        <p className={styles.maxProjects}>Maximum 6 projects reached</p>
      )}

      <p className={styles.draftNote}>
        Your projects are saved automatically in this browser. They are not
        public until you publish your portfolio.
      </p>
    </form>
  );
}

type ProjectCardProps = {
  project: PortfolioProject;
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

function ProjectCard({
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
}: ProjectCardProps) {
  const [newTechnology, setNewTechnology] = useState("");
  const liveUrlInvalid = !isValidProjectLink(project.liveUrl ?? "");
  const githubUrlInvalid = !isValidProjectLink(project.githubUrl ?? "");
  const figmaUrlInvalid = !isValidProjectLink(project.figmaUrl ?? "");

  const updateProject = <K extends keyof PortfolioProject,>(
    id: string,
    field: K,
    value: PortfolioProject[K]
  ) => {
    updateDraftProject(id, { [field]: value } as Partial<PortfolioProject>);
  };

  const addTechnology = () => {
    const tech = newTechnology.trim();
    if (
      tech &&
      !project.technologies.some((t) => t.toLowerCase() === tech.toLowerCase())
    ) {
      updateProject(project.id, "technologies", [...project.technologies, tech]);
      setNewTechnology("");
    }
  };

  const removeTechnology = (tech: string) => {
    updateProject(
      project.id,
      "technologies",
      project.technologies.filter((t) => t !== tech)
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
        onChange={(url) => updateProject(project.id, "imageUrl", url || null)}
      />

      <label className={styles.field}>
        <span>Project title</span>
        <input
          value={project.title}
          onChange={(e) => updateProject(project.id, "title", e.target.value)}
          placeholder="Name of your project"
        />
      </label>

      <label className={styles.field}>
        <span>Description</span>
        <textarea
          rows={3}
          value={project.description}
          onChange={(e) => updateProject(project.id, "description", e.target.value)}
          placeholder="What did you build? What was your role?"
        />
      </label>

      <div className={styles.field}>
        <span>Technologies</span>
        <div className={styles.technologies}>
          {project.technologies.map((tech) => (
            <button
              type="button"
              key={tech}
              onClick={() => removeTechnology(tech)}
              className={styles.techTag}
              aria-label={`Remove ${tech}`}
            >
              {tech} ×
            </button>
          ))}
        </div>
        <div className={styles.techInput}>
          <input
            aria-label="New technology"
            value={newTechnology}
            onChange={(e) => setNewTechnology(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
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
            onChange={(e) => updateProject(project.id, "liveUrl", e.target.value)}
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
            onChange={(e) => updateProject(project.id, "githubUrl", e.target.value)}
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