import { render, screen } from "@testing-library/react";
import { mockLocalDraft } from "utils/portfolio/mockPortfolio";
import PortfolioPreviewPage from "../../app/LMS/portfolio/preview/page";
import { getPortfolioStudentId } from "serverActions/portfolio/getPortfolioStudentId";
import { getMyPortfolio } from "serverActions/portfolio/getMyPortfolio";
import { getMyGuideReturns } from "serverActions/portfolio/getMyGuideReturns";
import { getMyShowcaseTeams } from "serverActions/portfolio/getMyShowcaseTeams";
import type { StudentGuideReturn } from "serverActions/portfolio/guideReturns";
import type { GroupShowcaseProjectOption } from "types/portfolioTypes";

jest.mock("serverActions/portfolio/getMyPortfolio", () => ({
  getMyPortfolio: jest.fn().mockResolvedValue({ success: true, data: null }),
}));

jest.mock("serverActions/portfolio/getPortfolioStudentId", () => ({
  getPortfolioStudentId: jest.fn().mockResolvedValue("test-student"),
}));

jest.mock("serverActions/portfolio/getPortfolioAvatar", () => ({
  getPortfolioAvatar: jest.fn().mockResolvedValue(null),
}));

jest.mock("serverActions/portfolio/getMyGuideReturns", () => ({
  getMyGuideReturns: jest.fn(),
}));

jest.mock("serverActions/portfolio/getMyShowcaseTeams", () => ({
  getMyShowcaseTeams: jest.fn(),
}));

// useDraft imports publish, which loads the real sign-in code.
jest.mock("serverActions/portfolio/publish", () => ({
  publishPortfolio: jest.fn(),
}));

describe("Portfolio preview page", () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
    jest.mocked(getMyPortfolio).mockResolvedValue({
      success: true,
      data: null,
    });
  });

  test("shows the student's saved draft with a preview banner", async () => {
    localStorage.setItem(
      "portfolio-draft:test-student",
      JSON.stringify({
        ...mockLocalDraft,
        content: {
          ...mockLocalDraft.content,
          profile: { ...mockLocalDraft.content.profile, headline: "Draft-only headline" },
        },
      })
    );

    render(<PortfolioPreviewPage />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading preview");
    expect(await screen.findByText("Draft-only headline")).toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveTextContent(
      "Preview — only you can see this. Not published yet."
    );
  });

  test("identifies a published portfolio in the preview banner", async () => {
    const updatedAt = "2026-12-01T00:00:00.000Z";
    jest.mocked(getMyPortfolio).mockResolvedValue({
      success: true,
      data: {
        content: {
          ...mockLocalDraft.content,
          availability: {
            ...mockLocalDraft.content.availability,
            availableFrom:
              mockLocalDraft.content.availability.availableFrom.toISOString(),
          },
        },
        slug: "anna-jonsdottir",
        visibility: "public",
        publishedAt: updatedAt,
        updatedAt,
      },
    });

    render(<PortfolioPreviewPage />);

    expect(await screen.findByRole("note")).toHaveTextContent(
      "Preview — only you can see this. This version is published."
    );
  });

  test("identifies unpublished edits to a published portfolio", async () => {
    const updatedAt = "2026-12-01T00:00:00.000Z";
    jest.mocked(getMyPortfolio).mockResolvedValue({
      success: true,
      data: {
        content: {
          ...mockLocalDraft.content,
          availability: {
            ...mockLocalDraft.content.availability,
            availableFrom:
              mockLocalDraft.content.availability.availableFrom.toISOString(),
          },
        },
        slug: "anna-jonsdottir",
        visibility: "public",
        publishedAt: updatedAt,
        updatedAt,
      },
    });
    localStorage.setItem(
      "portfolio-draft:test-student",
      JSON.stringify({
        ...mockLocalDraft,
        content: {
          ...mockLocalDraft.content,
          profile: {
            ...mockLocalDraft.content.profile,
            tagline: "An unpublished change",
          },
        },
        savedAt: updatedAt,
        basedOn: updatedAt,
      })
    );

    render(<PortfolioPreviewPage />);

    expect(await screen.findByRole("note")).toHaveTextContent(
      "Preview — only you can see this. You have unpublished changes."
    );
  });

  test("asks the student to sign in when nobody is signed in", async () => {
    jest.mocked(getPortfolioStudentId).mockResolvedValueOnce(null);

    render(<PortfolioPreviewPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Please sign in to edit your portfolio."
    );
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
  });

  test("resolves submitted projects in the standalone draft preview", async () => {
    const submission: StudentGuideReturn = {
      id: "return-123",
      projectName: "Project in private preview",
      guideTitle: "Web design",
      moduleNumber: 2,
      description: "A submitted project.",
      imageUrl: null,
      projectUrl: "https://example.com/source",
      liveVersion: "https://example.com/live",
    };
    localStorage.setItem(
      "portfolio-draft:test-student",
      JSON.stringify({
        ...mockLocalDraft,
        content: {
          ...mockLocalDraft.content,
          projects: [
            {
              id: "preview-project",
              source: "guideReturn",
              returnId: submission.id,
            },
          ],
        },
      })
    );
    jest.mocked(getMyGuideReturns).mockResolvedValue({
      success: true,
      data: [submission],
    });

    render(<PortfolioPreviewPage />);

    expect(
      await screen.findByRole("heading", {
        name: submission.projectName,
      })
    ).toBeInTheDocument();
    expect(getMyGuideReturns).toHaveBeenCalledWith([submission.id]);
  });

  test("resolves imported group projects in the standalone draft preview", async () => {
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
    localStorage.setItem(
      "portfolio-draft:test-student",
      JSON.stringify({
        ...mockLocalDraft,
        content: {
          ...mockLocalDraft.content,
          projects: [
            {
              id: "group-preview-project",
              source: "groupShowcase",
              teamId: showcaseProject.teamId,
            },
          ],
        },
      })
    );
    jest.mocked(getMyShowcaseTeams).mockResolvedValue({
      success: true,
      data: [showcaseProject],
    });

    render(<PortfolioPreviewPage />);

    expect(
      await screen.findByRole("heading", { name: showcaseProject.title })
    ).toBeInTheDocument();
    expect(screen.getByText("Group project")).toBeInTheDocument();
    expect(screen.getByText("Alex")).toBeInTheDocument();
    expect(getMyShowcaseTeams).toHaveBeenCalledWith([showcaseProject.teamId]);
  });
});

 jest.mock("serverActions/portfolio/deletePortfolio", () => ({ deletePortfolio: jest.fn() }));
