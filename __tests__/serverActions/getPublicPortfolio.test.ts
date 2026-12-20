/**
 * @jest-environment node
 */

import { Types } from "mongoose";
import {
  connect,
  clearDatabase,
  closeDatabase,
  createDummyUser,
} from "../__mocks__/mongoHandler";

import { auth } from "../../auth";
import { Portfolio } from "models/portfolio";
import { Return } from "models/return";
import { GroupProject } from "models/groupProject";
import { Team } from "models/team";
import { getPublicPortfolio } from "serverActions/portfolio/getPublicPortfolio";
import { mockPortfolioContent } from "utils/portfolio/mockPortfolio";

// Replace the real login function during tests
jest.mock("../../auth", () => ({
  auth: jest.fn(),
}));

const SLUG = "anna-jonsdottir";

/* Stores Anna's portfolio and returns its owner. */
const storePortfolio = async (visibility: "public" | "hidden") => {
  const owner = await createDummyUser();

  await Portfolio.create({
    studentId: owner._id,
    slug: SLUG,
    visibility,
    publishedAt: new Date("2026-11-05T12:00:00.000Z"),
    content: mockPortfolioContent,
  });

  return owner;
};

const signInAs = (id: string | null) =>
  (auth as jest.Mock).mockResolvedValue(id ? { user: { id } } : null);

describe("getPublicPortfolio", () => {
  beforeAll(async () => {
    await connect();
  });

  afterEach(async () => {
    await clearDatabase();
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await closeDatabase();
  });

  it("returns a public portfolio to a visitor who is not signed in", async () => {
    await storePortfolio("public");
    signInAs(null);

    const result = await getPublicPortfolio(SLUG);

    expect(result?.content.profile.name).toBe(mockPortfolioContent.profile.name);
  });

  it("returns only the content, no database ids", async () => {
    await storePortfolio("public");

    const result = await getPublicPortfolio(SLUG);

    expect(Object.keys(result ?? {})).toEqual(["content"]);
  });

  it("returns null for an unknown address", async () => {
    const result = await getPublicPortfolio("nobody-here");

    expect(result).toBeNull();
  });

  it("hides a hidden portfolio from visitors and other students", async () => {
    await storePortfolio("hidden");
    const otherStudent = await createDummyUser();

    signInAs(null);
    expect(await getPublicPortfolio(SLUG)).toBeNull();

    signInAs(otherStudent._id.toString());
    expect(await getPublicPortfolio(SLUG)).toBeNull();
  });

  it("shows a hidden portfolio to its owner", async () => {
    const owner = await storePortfolio("hidden");
    signInAs(owner._id.toString());

    const result = await getPublicPortfolio(SLUG);

    expect(result?.content.profile.name).toBe(mockPortfolioContent.profile.name);
  });

  it("finds the address in any letter case", async () => {
    await storePortfolio("public");

    const result = await getPublicPortfolio("Anna-Jonsdottir");

    expect(result).not.toBeNull();
  });

  it("batch-resolves only the portfolio owner's referenced guide submissions", async () => {
    const owner = await createDummyUser();
    const otherStudent = await createDummyUser();
    const guideId = new Types.ObjectId();
    const ownReturn = await Return.create({
      projectUrl: "https://example.com/own-source",
      liveVersion: "https://example.com/own-live",
      pictureUrl: "https://example.com/own-image.png",
      projectName: "My guide project",
      comment: "The project description",
      owner: owner._id,
      guide: guideId,
    });
    const foreignReturn = await Return.create({
      projectUrl: "https://example.com/foreign-source",
      liveVersion: "https://example.com/foreign-live",
      projectName: "Someone else's project",
      comment: "Not owned by the portfolio student",
      owner: otherStudent._id,
      guide: guideId,
    });
    await Portfolio.create({
      studentId: owner._id,
      slug: SLUG,
      visibility: "public",
      publishedAt: new Date("2026-11-05T12:00:00.000Z"),
      content: {
        ...mockPortfolioContent,
        projects: [
          {
            id: "own-reference",
            source: "guideReturn",
            returnId: ownReturn._id.toString(),
          },
          {
            id: "foreign-reference",
            source: "guideReturn",
            returnId: foreignReturn._id.toString(),
          },
        ],
      },
    });

    const result = await getPublicPortfolio(SLUG);

    expect(result?.resolvedReturns).toEqual({
      "own-reference": {
        title: "My guide project",
        description: "The project description",
        imageUrl: "https://example.com/own-image.png",
        projectUrl: "https://example.com/own-source",
        liveVersion: "https://example.com/own-live",
      },
    });
    expect(result?.content.projects[0]).not.toHaveProperty("title");
    expect(result?.content.projects[1]).not.toHaveProperty("title");
    expect(result?.content.projects[0]).not.toHaveProperty("returnId");
    expect(result?.content.projects[1]).not.toHaveProperty("returnId");
  });

  it("returns null when resolving guide submissions fails", async () => {
    const owner = await storePortfolio("public");
    const ownReturn = await Return.create({
      projectUrl: "https://example.com/source",
      liveVersion: "https://example.com/live",
      projectName: "My guide project",
      comment: "The project description",
      owner: owner._id,
      guide: new Types.ObjectId(),
    });
    await Portfolio.updateOne(
      { slug: SLUG },
      {
        $set: {
          "content.projects": [
            {
              id: "guide-reference",
              source: "guideReturn",
              returnId: ownReturn._id.toString(),
            },
          ],
        },
      }
    );
    jest.spyOn(Return, "find").mockImplementationOnce(() => {
      throw new Error("database unavailable");
    });
    jest.spyOn(console, "error").mockImplementation(() => {});

    await expect(getPublicPortfolio(SLUG)).resolves.toBeNull();
  });

  it("resolves current showcase details and consented names without exposing the team id", async () => {
    const owner = await createDummyUser();
    const teammate = await createDummyUser();
    const groupProject = await GroupProject.create({
      title: "Community project",
      startDate: new Date("2026-01-01T00:00:00.000Z"),
      endDate: new Date("2026-02-01T00:00:00.000Z"),
      status: "active",
      createdBy: owner._id,
    });
    const team = await Team.create({
      project: groupProject._id,
      name: "Team Garden",
      members: [owner._id, teammate._id],
      projectName: "Community Garden",
      projectDescription: "A place for neighbours to grow food.",
      coverImage: "https://example.com/garden.png",
      links: { website: "https://garden.example.com" },
      showcaseConsents: [{ user: teammate._id, name: true }],
    });
    await Portfolio.create({
      studentId: owner._id,
      slug: SLUG,
      visibility: "public",
      publishedAt: new Date("2026-11-05T12:00:00.000Z"),
      content: {
        ...mockPortfolioContent,
        projects: [
          {
            id: "group-project-card",
            source: "groupShowcase",
            teamId: team._id.toString(),
          },
        ],
      },
    });

    const first = await getPublicPortfolio(SLUG);
    expect(first?.content.projects).toEqual([
      { id: "group-project-card", source: "groupShowcase" },
    ]);
    expect(first?.resolvedShowcaseProjects).toEqual({
      "group-project-card": {
        title: "Community Garden",
        description: "A place for neighbours to grow food.",
        imageUrl: "https://example.com/garden.png",
        liveUrl: "https://garden.example.com",
        githubUrl: "",
        figmaUrl: "",
        memberNames: [teammate.name],
        showcaseUrl: `/showcase/${team._id}`,
      },
    });
    expect(first?.content.projects[0]).not.toHaveProperty("teamId");

    await Team.updateOne(
      { _id: team._id },
      { $set: { "showcaseConsents.0.name": false } }
    );
    const afterWithdrawal = await getPublicPortfolio(SLUG);

    expect(
      afterWithdrawal?.resolvedShowcaseProjects?.["group-project-card"]
        .memberNames
    ).toEqual([]);
  });

});
