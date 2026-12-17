import { act, render, screen } from "@testing-library/react";
import Preview from "../../app/LMS/portfolio/builder/Preview";
import { getMyGuideReturns } from "serverActions/portfolio/getMyGuideReturns";
import { getMyShowcaseTeams } from "serverActions/portfolio/getMyShowcaseTeams";
import type { StudentGuideReturn } from "serverActions/portfolio/guideReturns";
import type {
  GroupShowcaseProjectOption,
  LocalDraft,
} from "types/portfolioTypes";
import { mockPortfolioContent } from "utils/portfolio/mockPortfolio";

jest.mock("serverActions/portfolio/getMyGuideReturns", () => ({
  getMyGuideReturns: jest.fn(),
}));

jest.mock("serverActions/portfolio/getMyShowcaseTeams", () => ({
  getMyShowcaseTeams: jest.fn(),
}));

const submission: StudentGuideReturn = {
  id: "return-123",
  projectName: "A project from class",
  guideTitle: "Web design",
  moduleNumber: 2,
  description: "A submitted project.",
  imageUrl: null,
  projectUrl: "https://example.com/source",
  liveVersion: "https://example.com/live",
};

const createDraft = (): LocalDraft => ({
  content: {
    ...mockPortfolioContent,
    projects: [
      {
        id: "portfolio-project",
        source: "guideReturn",
        returnId: submission.id,
      },
    ],
  },
  savedAt: "",
  basedOn: null,
});

describe("Portfolio preview submitted projects", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(getMyShowcaseTeams).mockResolvedValue({
      success: true,
      data: [],
    });
  });

  it("requests referenced submissions and shows them after they resolve", async () => {
    let resolveLookup!: (
      result: Awaited<ReturnType<typeof getMyGuideReturns>>
    ) => void;
    jest.mocked(getMyGuideReturns).mockReturnValue(
      new Promise((resolve) => {
        resolveLookup = resolve;
      })
    );

    render(<Preview draft={createDraft()} setTheme={jest.fn()} />);

    expect(getMyGuideReturns).toHaveBeenCalledWith([submission.id]);
    expect(
      screen.getByRole("heading", { name: "Loading submitted project…" })
    ).toBeInTheDocument();

    await act(async () => {
      resolveLookup({ success: true, data: [submission] });
    });

    expect(
      screen.getByRole("heading", { name: submission.projectName })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Submitted project unavailable" })
    ).not.toBeInTheDocument();
  });

  it("resolves showcase projects and displays consented team names", async () => {
    const showcaseProject: GroupShowcaseProjectOption = {
      teamId: "team-123",
      title: "Community Garden",
      description: "A place for neighbours to grow food.",
      imageUrl: null,
      liveUrl: "https://garden.example.com",
      githubUrl: "",
      figmaUrl: "",
      memberNames: ["Alex"],
      showcaseUrl: "/showcase/team-123",
    };
    jest.mocked(getMyShowcaseTeams).mockResolvedValue({
      success: true,
      data: [showcaseProject],
    });
    const draft: LocalDraft = {
      ...createDraft(),
      content: {
        ...mockPortfolioContent,
        projects: [
          {
            id: "group-portfolio-project",
            source: "groupShowcase",
            teamId: showcaseProject.teamId,
          },
        ],
      },
    };

    render(<Preview draft={draft} setTheme={jest.fn()} />);

    expect(getMyShowcaseTeams).toHaveBeenCalledWith([showcaseProject.teamId]);
    expect(
      await screen.findByRole("heading", { name: showcaseProject.title })
    ).toBeInTheDocument();
    expect(screen.getByText("Group project")).toBeInTheDocument();
    expect(screen.getByText("Alex")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Vefskólinn showcase" })
    ).toHaveAttribute("href", showcaseProject.showcaseUrl);
  });

  it("shows unavailable only after a successful lookup finds no submission", async () => {
    jest.mocked(getMyGuideReturns).mockResolvedValue({
      success: true,
      data: [],
    });

    render(<Preview draft={createDraft()} setTheme={jest.fn()} />);

    expect(
      await screen.findByRole("heading", {
        name: "Submitted project unavailable",
      })
    ).toBeInTheDocument();
  });

  it("surfaces lookup failures instead of showing an unavailable project", async () => {
    jest.mocked(getMyGuideReturns).mockResolvedValue({
      success: false,
      message: "Could not load your submitted projects.",
    });

    render(<Preview draft={createDraft()} setTheme={jest.fn()} />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load your submitted projects."
    );
    expect(
      screen.getByRole("heading", { name: "Could not load submitted project" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Submitted project unavailable" })
    ).not.toBeInTheDocument();
  });
});
