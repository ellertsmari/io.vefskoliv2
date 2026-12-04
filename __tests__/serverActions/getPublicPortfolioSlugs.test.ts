/**
 * @jest-environment node
 */

import { connect, clearDatabase, closeDatabase, createDummyUser } from "../__mocks__/mongoHandler";
import { Portfolio } from "models/portfolio";
import { getPublicPortfolioSlugs } from "serverActions/portfolio/getPublicPortfolioSlugs";
import { mockPortfolioContent } from "utils/portfolio/mockPortfolio";

const storePortfolio = async (slug: string, visibility: "public" | "hidden") => {
  const owner = await createDummyUser();
  await Portfolio.create({
    studentId: owner._id,
    slug,
    visibility,
    publishedAt: new Date("2026-11-05T12:00:00.000Z"),
    content: mockPortfolioContent,
  });
};

describe("getPublicPortfolioSlugs", () => {
  beforeAll(async () => {
    await connect();
  });

  afterEach(async () => {
    await clearDatabase();
  });

  afterAll(async () => {
    await closeDatabase();
  });

  it("returns only the public portfolios, with the date they last changed", async () => {
    await storePortfolio("anna-jonsdottir", "public");
    await storePortfolio("secret-student", "hidden");

    const result = await getPublicPortfolioSlugs();

    expect(result).toEqual([
      { slug: "anna-jonsdottir", updatedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/) },
    ]);
  });

  it("returns an empty list when nobody has published", async () => {
    expect(await getPublicPortfolioSlugs()).toEqual([]);
  });
});
