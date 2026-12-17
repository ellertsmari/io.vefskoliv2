import { render, screen } from "@testing-library/react";
import { getCompletedSteps } from "../../app/LMS/portfolio/builder/steps";
import StepRail from "../../app/LMS/portfolio/builder/StepRail";
import { mockLocalDraft } from "utils/portfolio/mockPortfolio";

test("completion follows draft content and local theme visit", () => {
  const draft = { ...mockLocalDraft, themeVisited: false, content: { ...mockLocalDraft.content, profile: { ...mockLocalDraft.content.profile, name: " ", headline: "" }, projects: [], contact: {} } };
  expect(getCompletedSteps(draft)).toEqual([]);
  expect(getCompletedSteps({ ...draft, themeVisited: true, content: { ...draft.content, profile: { ...draft.content.profile, name: "Anna", headline: "Designer" }, contact: { email: "anna@example.com" } } })).toEqual(["profile", "theme", "contact"]);
  expect(getCompletedSteps({ ...draft, content: { ...draft.content, projects: mockLocalDraft.content.projects } })).toEqual(["projects"]);
});

test("announces completed inactive steps only", () => {
  render(<StepRail activeStep="profile" completedSteps={["profile", "theme"]} onStepChange={jest.fn()} />);
  expect(screen.getByRole("button", { name: "Profile" })).toHaveAttribute("aria-current", "step");
  expect(screen.getByRole("button", { name: "Theme, done" })).toBeInTheDocument();
});
