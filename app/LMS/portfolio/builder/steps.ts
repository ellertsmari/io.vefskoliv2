import type { LocalDraft } from "types/portfolioTypes";

// Issue #31: the four steps shared by the builder navigation and editor.
// Step components will be implemented in their respective issues.
export const PORTFOLIO_STEPS = [
  { id: "profile", label: "Profile" },
  { id: "projects", label: "Projects" },
  { id: "theme", label: "Theme" },
  { id: "contact", label: "Contact" },
] as const;

export type PortfolioStepId = (typeof PORTFOLIO_STEPS)[number]["id"];

export function getCompletedSteps(draft: LocalDraft): PortfolioStepId[] {
  const { profile, projects, contact } = draft.content;
  const completed: PortfolioStepId[] = [];
  if (profile.name.trim() && profile.headline.trim()) completed.push("profile");
  if (
    projects.some((project) => {
      if (project.source === "guideReturn") return Boolean(project.returnId.trim());
      if (project.source === "groupShowcase") return Boolean(project.teamId.trim());
      return Boolean(project.title.trim());
    })
  ) {
    completed.push("projects");
  }
  if (draft.themeVisited) completed.push("theme");
  if ([contact?.email, contact?.linkedinUrl, contact?.githubUrl, contact?.cvUrl].some(value => value?.trim())) completed.push("contact");
  return completed;
}
