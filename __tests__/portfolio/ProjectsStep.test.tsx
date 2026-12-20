import { render, screen, within } from "@testing-library/react";
import ProjectsStep from "../../app/LMS/portfolio/steps/ProjectsStep";
import { getMyGuideReturns } from "serverActions/portfolio/getMyGuideReturns";
import { getMyShowcaseTeams } from "serverActions/portfolio/getMyShowcaseTeams";
import type { StudentGuideReturn } from "serverActions/portfolio/guideReturns";
import type {
  GroupShowcaseProjectOption,
  PortfolioProject,
} from "types/portfolioTypes";

jest.mock("serverActions/portfolio/getMyGuideReturns", () => ({
  getMyGuideReturns: jest.fn(),
}));

jest.mock("serverActions/portfolio/getMyShowcaseTeams", () => ({
  getMyShowcaseTeams: jest.fn(),
}));

jest.mock("UIcomponents/imageUpload/ImageUploadField", () => ({
  ImageUploadField: () => <div>Project image upload</div>,
}));

describe("ProjectsStep", () => {
  const selectedSubmission: StudentGuideReturn = {
    id: "return-selected",
    projectName: "Selected course project",
    guideTitle: "Web design",
    moduleNumber: 2,
    description: "A project submitted for class.",
    imageUrl: null,
    projectUrl: "https://example.com/source",
    liveVersion: "https://example.com/live",
  };
  const availableSubmission: StudentGuideReturn = {
    ...selectedSubmission,
    id: "return-available",
    projectName: "Available course project",
  };
  const showcaseProject: GroupShowcaseProjectOption = {
    teamId: "team-123",
    title: "Community Garden",
    description: "A place for neighbours to grow food.",
    imageUrl: "https://example.com/garden.png",
    liveUrl: "https://garden.example.com",
    githubUrl: "",
    figmaUrl: "",
    memberNames: ["Alex", "Sam"],
    showcaseUrl: "/showcase/team-123",
  };

  beforeEach(() => {
    jest.mocked(getMyGuideReturns).mockResolvedValue({
      success: true,
      data: [selectedSubmission, availableSubmission],
    });
    jest.mocked(getMyShowcaseTeams).mockResolvedValue({
      success: true,
      data: [showcaseProject],
    });
  });

  it("shows selected submissions alongside own projects in their saved order", async () => {
    const projects: PortfolioProject[] = [
      {
        id: "own-project",
        source: "custom",
        title: "Own project",
        description: "A self-directed project.",
        imageUrl: null,
        technologies: [],
      },
      {
        id: "selected-project",
        source: "guideReturn",
        returnId: selectedSubmission.id,
      },
    ];
    const { container } = render(
      <ProjectsStep
        projects={projects}
        addProject={jest.fn()}
        updateProject={jest.fn()}
        removeProject={jest.fn()}
        reorderProject={jest.fn()}
      />
    );

    const selectedHeading = await screen.findByRole("heading", {
      name: selectedSubmission.projectName,
    });
    expect(selectedHeading).toBeInTheDocument();

    const projectList = screen.getByRole("region", {
      name: "Projects in your portfolio",
    });
    const orderedProjects = Array.from(
      container.querySelectorAll("[data-reorder-id]")
    ).map((project) => project.getAttribute("data-reorder-id"));
    expect(orderedProjects).toEqual(["own-project", "selected-project"]);

    expect(
      within(projectList).getByRole("button", {
        name: `Drag ${selectedSubmission.projectName} to reorder`,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: `Add ${availableSubmission.projectName} to portfolio`,
      })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: `Add ${selectedSubmission.projectName} to portfolio`,
      })
    ).not.toBeInTheDocument();
  });

  it("offers showcase teams and labels selected group projects", async () => {
    const addProject = jest.fn();
    const { container } = render(
      <ProjectsStep
        projects={[
          {
            id: "portfolio-group-project",
            source: "groupShowcase",
            teamId: showcaseProject.teamId,
          },
        ]}
        addProject={addProject}
        updateProject={jest.fn()}
        removeProject={jest.fn()}
        reorderProject={jest.fn()}
      />
    );

    expect(
      await screen.findByRole("heading", { name: showcaseProject.title })
    ).toBeInTheDocument();
    expect(screen.getByText("GROUP PROJECT")).toBeInTheDocument();
    expect(screen.getByText("Alex, Sam")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: `Add group project ${showcaseProject.title} to portfolio`,
      })
    ).not.toBeInTheDocument();

    const orderedProjects = Array.from(
      container.querySelectorAll("[data-reorder-id]")
    ).map((project) => project.getAttribute("data-reorder-id"));
    expect(orderedProjects).toEqual(["portfolio-group-project"]);
  });

  it("offers a group project that is not already selected", async () => {
    render(
      <ProjectsStep
        projects={[]}
        addProject={jest.fn()}
        updateProject={jest.fn()}
        removeProject={jest.fn()}
        reorderProject={jest.fn()}
      />
    );

    expect(
      await screen.findByRole("button", {
        name: `Add group project ${showcaseProject.title} to portfolio`,
      })
    ).toBeInTheDocument();
  });
});
