/**
 * @jest-environment node
 */

import {
  connect,
  clearDatabase,
  closeDatabase,
  createDummyUser,
} from "../__mocks__/mongoHandler";

import { auth } from "../../auth";
import { Portfolio } from "models/portfolio";
import { publishPortfolio } from "serverActions/portfolio/publish";
import { mockPortfolioContent } from "utils/portfolio/mockPortfolio";

jest.mock("../../auth", () => ({
  auth: jest.fn(),
}));

const publishInput = (slug: string) => ({
  content: mockPortfolioContent,
  slug,
  visibility: "public" as const,
});

describe("publishPortfolio", () => {
  beforeAll(async () => {
    await connect();
  });

  afterEach(async () => {
    await clearDatabase();
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await closeDatabase();
  });

  it("rejects a slug that is not lowercase alphanumeric or hyphen", async () => {
    const student = await createDummyUser();
    (auth as jest.Mock).mockResolvedValue({
      user: { id: student._id.toString() },
    });

    const result = await publishPortfolio(publishInput("Anna Jónsdóttir"));

    expect(result).toMatchObject({
      success: false,
      errors: {
        slug: [
          "Slug must contain only lowercase letters, numbers, and hyphens.",
        ],
      },
    });
    await expect(Portfolio.countDocuments()).resolves.toBe(0);
  });

  it("collects invalid links by field and does not save", async () => {
    const student = await createDummyUser();
    (auth as jest.Mock).mockResolvedValue({
      user: { id: student._id.toString() },
    });

    const content = {
      ...mockPortfolioContent,
      profile: {
        ...mockPortfolioContent.profile,
        photoUrl: "javascript:alert(1)",
      },
      projects: [
        {
          ...mockPortfolioContent.projects[0],
          imageUrl: "data:image/svg+xml,<svg>",
          liveUrl: "ftp://example.com",
        },
        ...mockPortfolioContent.projects.slice(1),
      ],
      contact: {
        ...mockPortfolioContent.contact,
        linkedinUrl: "//example.com/profile",
        cvUrl: "mailto:anna@example.com",
      },
    };

    const result = await publishPortfolio({
      ...publishInput("anna-jonsdottir"),
      content,
    });

    expect(result).toMatchObject({
      success: false,
      errors: {
        "content.profile.photoUrl": [
          "Invalid link: javascript:alert(1)",
        ],
        "content.projects[0].imageUrl": [
          "Invalid link: data:image/svg+xml,<svg>",
        ],
        "content.projects[0].liveUrl": ["Invalid link: ftp://example.com"],
        "content.contact.linkedinUrl": [
          "Invalid link: //example.com/profile",
        ],
        "content.contact.cvUrl": ["Invalid link: mailto:anna@example.com"],
      },
    });
    await expect(Portfolio.countDocuments()).resolves.toBe(0);
  });

  it("saves the portfolio and returns serializable dates", async () => {
    const student = await createDummyUser();
    (auth as jest.Mock).mockResolvedValue({
      user: { id: student._id.toString() },
    });

    const result = await publishPortfolio(publishInput("anna-jonsdottir"));

    expect(result).toMatchObject({
      success: true,
      data: {
        slug: "anna-jonsdottir",
        visibility: "public",
        content: {
          accentColor: mockPortfolioContent.accentColor,
          availability: {
            availableFrom:
              mockPortfolioContent.availability.availableFrom.toISOString(),
          },
        },
      },
    });
    await expect(Portfolio.countDocuments()).resolves.toBe(1);
  });

  it("returns a field validation error when the slug is already in use", async () => {
    const firstStudent = await createDummyUser();
    const secondStudent = await createDummyUser();
    await Portfolio.create({
      studentId: firstStudent._id,
      slug: "taken-slug",
      visibility: "public",
      publishedAt: new Date(),
      content: mockPortfolioContent,
    });

    (auth as jest.Mock).mockResolvedValue({
      user: { id: secondStudent._id.toString() },
    });

    const result = await publishPortfolio(publishInput("taken-slug"));

    expect(result).toMatchObject({
      success: false,
      errors: {
        slug: ["This portfolio URL is already in use."],
      },
    });
  });
});
