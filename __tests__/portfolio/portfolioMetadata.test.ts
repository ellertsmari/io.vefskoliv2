/**
 * @jest-environment node
 */
import { generateMetadata } from "../../app/portfolio/[slug]/page";
import { getPublicPortfolio } from "serverActions/portfolio/getPublicPortfolio";
import { portfolioDescription } from "utils/portfolio/portfolioDescription";
import { mockPublicPortfolio } from "utils/portfolio/mockPortfolio";
import type { PublicPortfolioContent } from "types/portfolioTypes";

jest.mock("serverActions/portfolio/getPublicPortfolio", () => ({
  getPublicPortfolio: jest.fn(),
}));

const withProfile = (
  changes: Partial<PublicPortfolioContent["profile"]>
): PublicPortfolioContent => ({
  ...mockPublicPortfolio.content,
  profile: { ...mockPublicPortfolio.content.profile, ...changes },
});

const metadataFor = (slug: string) => generateMetadata({ params: Promise.resolve({ slug }) });

describe("portfolio page metadata", () => {
  it("puts the student's name first in the title", async () => {
    (getPublicPortfolio as jest.Mock).mockResolvedValue({
      content: withProfile({ name: "Anna Jónsdóttir" }),
    });

    const metadata = await metadataFor("anna-jonsdottir");

    expect(metadata.title).toBe("Anna Jónsdóttir · Portfolio · Vefskólinn");
    expect(metadata.alternates?.canonical).toBe("/portfolio/anna-jonsdottir");
    expect(metadata.description).toBeTruthy();
  });

  it("gives a not-found title for an unknown or hidden portfolio", async () => {
    (getPublicPortfolio as jest.Mock).mockResolvedValue(null);

    const metadata = await metadataFor("nobody-here");

    expect(metadata.title).toBe("Portfolio not found · Vefskólinn");
    expect(metadata).not.toHaveProperty("description");
  });
});

describe("portfolioDescription", () => {
  it("joins the headline and the bio", () => {
    expect(
      portfolioDescription(withProfile({ headline: "Frontend developer", about: "I like CSS." }))
    ).toBe("Frontend developer. I like CSS.");
  });

  it("cuts a long bio on a whole word, short enough for search results", () => {
    const about = "I build websites. ".repeat(20).trim();
    const description = portfolioDescription(withProfile({ headline: "", about }));

    expect(description.length).toBeLessThanOrEqual(155);
    // Ends with … right after a whole word of the bio.
    expect(description).toMatch(/\S…$/);
    expect(about.startsWith(`${description.slice(0, -1)} `)).toBe(true);
  });

  it("falls back to the name when the student wrote nothing about themselves", () => {
    expect(portfolioDescription(withProfile({ name: "Anna", headline: "", about: "" }))).toBe(
      "Anna's portfolio at Vefskólinn."
    );
  });
});
