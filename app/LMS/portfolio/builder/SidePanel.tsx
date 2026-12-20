import { useRef } from "react";
import styles from "./SidePanel.module.css";
import { PORTFOLIO_STEPS, type PortfolioStepId } from "./steps";
import ProfileStep, { type ProfileProps } from "../steps/ProfileStep";
import ProjectsStep from "../steps/ProjectsStep";
import ThemeStep from "../steps/ThemeStep";
import ContactStep from "../steps/ContactStep";
import type {
  LocalDraft,
  PortfolioTheme,
  PortfolioProject,
  PortfolioContent,
  PortfolioTextStyle,
} from "types/portfolioTypes";

type SidePanelProps = ProfileProps & {
  activeStep: PortfolioStepId;
  updateContact: (changes: Partial<PortfolioContent["contact"]>) => void;
  contactReady: boolean;
  draft: LocalDraft;
  setTheme: (theme: PortfolioTheme) => void;
  addProject: (project?: PortfolioProject) => void;
  setAccentColor: (color: string) => void;
  updateTextStyle: (changes: Partial<PortfolioTextStyle>) => void;
  updateProject: (id: string, project: PortfolioProject) => void;
  removeProject: (id: string) => void;
  reorderProject: (draggedId: string, targetId: string) => void;
  onStepChange: (step: PortfolioStepId) => void;
  onPublish: () => void;
  publishDisabled: boolean;
};

// The form fields for each step belong to their own GitHub tasks.
export default function SidePanel({
  activeStep,
  draft,
  setTheme,
  setAccentColor,
  updateTextStyle,
  addProject,
  updateProject,
  removeProject,
  reorderProject,
  updateContact,
  contactReady,
  onStepChange,
  onPublish,
  publishDisabled,
  ...profileProps
}: SidePanelProps) {
  const stepNumber = PORTFOLIO_STEPS.findIndex((step) => step.id === activeStep) + 1;
  const stepName = PORTFOLIO_STEPS[stepNumber - 1].label;
  const nextStep = PORTFOLIO_STEPS[stepNumber];
  const panelRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // "Next" brings the new step's top into view and moves focus to its heading,
  // so screen readers announce it. The heading stays the same element.
  const goToStep = (step: PortfolioStepId) => {
    onStepChange(step);
    if (panelRef.current) {
      panelRef.current.scrollTop = 0; // when the panel has its own scroll
      panelRef.current.scrollIntoView({ block: "start" }); // when the page scrolls
    }
    headingRef.current?.focus({ preventScroll: true });
  };

  let stepContent;
  let title;
  let description;

  if (activeStep === "profile") {
    stepContent = <ProfileStep {...profileProps} />;
    title = "Tell your story";
    description = "This is shown on your About page. Keep it short — visitors skim.";
  } else if (activeStep === "projects") {
    stepContent = (
      <ProjectsStep
        projects={draft.content.projects}
        addProject={addProject}
        updateProject={updateProject}
        removeProject={removeProject}
        reorderProject={reorderProject}
      />
    );
    title = "Choose your best work";
    description = "Select course submissions or group projects, or add your own. Choose up to six.";
  } else if (activeStep === "theme") {
    stepContent = (
      <ThemeStep
        draft={draft}
        setTheme={setTheme}
        setAccentColor={setAccentColor}
        updateTextStyle={updateTextStyle}
      />
    );
    title = "Pick a look";
    description = "Your content stays the same — only the style changes. You can switch any time.";
  } else {
    stepContent = <ContactStep contact={draft.content.contact} updateContact={updateContact} ready={contactReady} />;
    title = "Help them reach you";
    description = "Your CV and links appear in the footer of every page.";
  }

  return (
    <section ref={panelRef} className={styles.panel} aria-label="Portfolio step settings">
      <div className={styles.panelTitle}>PORTFOLIO BUILDER</div>
      <div className={styles.content}>
        <div className={styles.stepInfo}>
          <span>
            {String(stepNumber).padStart(2, "0")} —{" "}
            {activeStep === "contact" ? "CV & CONTACTS" : stepName.toUpperCase()}
          </span>
          <span className={styles.badge}>Step {stepNumber} of 4</span>
        </div>
        <h1 ref={headingRef} tabIndex={-1} className={styles.heading}>{title}</h1>
        <p className={styles.description}>{description}</p>
        {activeStep === "profile" && (
          <div className={styles.welcome}>
            <strong>Welcome! Your portfolio starts empty.</strong>
            <p>
              Fill in the 4 steps — the preview updates as you go. Nothing is
              public until you publish.
            </p>
          </div>
        )}
        <div className={styles.placeholder}>{stepContent}</div>
        <div className={styles.stepFooter}>
          {nextStep ? (
            <button
              type="button"
              className={styles.nextButton}
              onClick={() => goToStep(nextStep.id)}
            >
              Next: {nextStep.label}
            </button>
          ) : (
            <button
              type="button"
              className={styles.nextButton}
              onClick={onPublish}
              disabled={publishDisabled}
            >
              Publish portfolio
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
