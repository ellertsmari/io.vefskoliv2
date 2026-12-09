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

  it.each([
    ["Anna Jónsdóttir", "Use only lowercase letters, numbers and single hyphens between words."],
    ["-anna", "Use only lowercase letters, numbers and single hyphens between words."],
    ["anna-", "Use only lowercase letters, numbers and single hyphens between words."],
    ["anna--smith", "Use only lowercase letters, numbers and single hyphens between words."],
    ["---", "Use only lowercase letters, numbers and single hyphens between words."],
    ["ab", "The address must be at least 3 characters."],
    ["a".repeat(61), "The address can be at most 60 characters."],
  ])("rejects invalid slug %s", async (slug, message) => {
    const student = await createDummyUser();
    (auth as jest.Mock).mockResolvedValue({
      user: { id: student._id.toString() },
    });

    const result = await publishPortfolio(publishInput(slug));

    expect(result).toMatchObject({
      success: false,
      errors: {
        slug: [message],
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
          "Profile: the profile photo link must start with http:// or https://.",
        ],
        "content.projects[0].imageUrl": [
          "Project 1: the image link must start with http:// or https://.",
        ],
        "content.projects[0].liveUrl": [
          "Project 1: the live link must start with http:// or https://.",
        ],
        "content.contact.linkedinUrl": [
          "Contact: the LinkedIn link must start with http:// or https://.",
        ],
        "content.contact.cvUrl": [
          "Contact: the CV link must start with http:// or https://.",
        ],
      },
    });
    await expect(Portfolio.countDocuments()).resolves.toBe(0);
  });

  it("rejects an accent color that is not a 6-digit hex value", async () => {
    const student = await createDummyUser();
    (auth as jest.Mock).mockResolvedValue({
      user: { id: student._id.toString() },
    });

    const result = await publishPortfolio({
      ...publishInput("anna-jonsdottir"),
      content: { ...mockPortfolioContent, accentColor: "red" },
    });

    expect(result).toMatchObject({
      success: false,
      errors: {
        content: ["Invalid"],
      },
    });
    await expect(Portfolio.countDocuments()).resolves.toBe(0);
  });

  it("publishes when the optional text fields are empty", async () => {
    const student = await createDummyUser();
    (auth as jest.Mock).mockResolvedValue({
      user: { id: student._id.toString() },
    });

    const result = await publishPortfolio({
      ...publishInput("anna-empty"),
      content: {
        ...mockPortfolioContent,
        profile: { ...mockPortfolioContent.profile, tagline: "" },
        availability: {
          ...mockPortfolioContent.availability,
          openToInternships: false,
          lookingFor: "",
        },
        projects: [{ ...mockPortfolioContent.projects[0], description: "" }],
      },
    });

    expect(result.success).toBe(true);
  });

  it("explains which required field is empty and does not save", async () => {
    const student = await createDummyUser();
    (auth as jest.Mock).mockResolvedValue({
      user: { id: student._id.toString() },
    });

    const result = await publishPortfolio({
      ...publishInput("anna-no-name"),
      content: {
        ...mockPortfolioContent,
        profile: { ...mockPortfolioContent.profile, name: "  " },
      },
    });

     expect(result).toMatchObject({
      success: false,
      errors: { content: ["Add your name in the Profile step."] },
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
