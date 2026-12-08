import { render, screen } from "@testing-library/react";
import { mockLocalDraft } from "utils/portfolio/mockPortfolio";
import PortfolioPreviewPage from "../../app/LMS/portfolio/preview/page";
import { getPortfolioStudentId } from "serverActions/portfolio/getPortfolioStudentId";

jest.mock("serverActions/portfolio/getMyPortfolio", () => ({
  getMyPortfolio: jest.fn().mockResolvedValue({ success: true, data: null }),
}));

jest.mock("serverActions/portfolio/getPortfolioStudentId", () => ({
  getPortfolioStudentId: jest.fn().mockResolvedValue("test-student"),
}));

jest.mock("serverActions/portfolio/getPortfolioAvatar", () => ({
  getPortfolioAvatar: jest.fn().mockResolvedValue(null),
}));

// useDraft imports publish, which loads the real sign-in code.
jest.mock("serverActions/portfolio/publish", () => ({
  publishPortfolio: jest.fn(),
}));

describe("Portfolio preview page", () => {
  beforeEach(() => {
    localStorage.clear();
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

  test("asks the student to sign in when nobody is signed in", async () => {
    jest.mocked(getPortfolioStudentId).mockResolvedValueOnce(null);

    render(<PortfolioPreviewPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Please sign in to edit your portfolio."
    );
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
  });
});
