/**
 * @jest-environment node
 */
import robots from "../../app/robots";
import sitemap from "../../app/sitemap";
import { getPublicGuides } from "serverActions/getPublicGuides";
import { getPublicBriefs } from "serverActions/groups/getPublicBriefs";
import { getPublicPortfolioSlugs } from "serverActions/portfolio/getPublicPortfolioSlugs";

jest.mock("serverActions/getPublicGuides", () => ({
  getPublicGuides: jest.fn(),
}));
jest.mock("serverActions/groups/getPublicBriefs", () => ({
  getPublicBriefs: jest.fn(),
}));
jest.mock("serverActions/portfolio/getPublicPortfolioSlugs", () => ({
  getPublicPortfolioSlugs: jest.fn(),
}));

beforeEach(() => {
  (getPublicPortfolioSlugs as jest.Mock).mockResolvedValue([]);
});

describe("robots.txt", () => {
  it("opens the site, closes the login side and points at the sitemap", () => {
    const result = robots();
    expect(result.sitemap).toBe("https://io.vefskoli.is/sitemap.xml");
    expect(result.rules).toMatchObject({ userAgent: "*", allow: "/" });
    expect((result.rules as { disallow: string[] }).disallow).toContain("/LMS/");
  });

  it("lets search engines read the student portfolios", () => {
    const { disallow } = robots().rules as { disallow: string[] };
    expect(disallow.some((path) => "/portfolio/anna-jonsdottir".startsWith(path))).toBe(false);
  });
});

describe("sitemap.xml", () => {
  it("lists the public pages, every guide and every public brief, with dates where they are usable", async () => {
    (getPublicBriefs as jest.Mock).mockResolvedValue([
      { brief: { slug: "connecting-to-the-world", updated: "2026-10-01" } },
      { brief: { slug: "first-website", updated: "2026-08-20" } },
    ]);
    (getPublicGuides as jest.Mock).mockResolvedValue([
      { _id: "5f13205ab279dc27c467ca56", updatedAt: "2026-09-01T10:00:00.000Z" },
      // Hand-imported: no dates at all.
      { _id: "65046cf9e886e4185644aab9" },
    ]);

    const urls = await sitemap();

    expect(urls.map((u) => u.url)).toEqual([
      "https://io.vefskoli.is",
      "https://io.vefskoli.is/guides",
      "https://io.vefskoli.is/showcase",
      "https://io.vefskoli.is/projects",
      "https://io.vefskoli.is/guides/5f13205ab279dc27c467ca56",
      "https://io.vefskoli.is/guides/65046cf9e886e4185644aab9",
      "https://io.vefskoli.is/projects/connecting-to-the-world",
      "https://io.vefskoli.is/projects/first-website",
    ]);
    expect(urls[4].lastModified).toBe("2026-09-01T10:00:00.000Z");
    expect(urls[5]).not.toHaveProperty("lastModified");
    expect(urls[6].lastModified).toBe("2026-10-01");
    expect(urls[7].lastModified).toBe("2026-08-20");
  });

  it("lists every public portfolio with the date it last changed", async () => {
    (getPublicGuides as jest.Mock).mockResolvedValue([]);
    (getPublicBriefs as jest.Mock).mockResolvedValue([]);
    (getPublicPortfolioSlugs as jest.Mock).mockResolvedValue([
      { slug: "anna-jonsdottir", updatedAt: "2026-11-30T12:00:00.000Z" },
    ]);

    const urls = await sitemap();

    expect(urls.at(-1)).toMatchObject({
      url: "https://io.vefskoli.is/portfolio/anna-jonsdottir",
      lastModified: "2026-11-30T12:00:00.000Z",
    });
  });

  it("still lists the public pages when the guides can't be read", async () => {
    (getPublicGuides as jest.Mock).mockResolvedValue(null);
    (getPublicBriefs as jest.Mock).mockResolvedValue([]);
    expect(await sitemap()).toHaveLength(4);
  });
});
