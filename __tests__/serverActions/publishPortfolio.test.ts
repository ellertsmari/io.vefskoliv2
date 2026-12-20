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
import { Types } from "mongoose";
import { Portfolio } from "models/portfolio";
import { Return } from "models/return";
import { GroupProject } from "models/groupProject";
import { Team } from "models/team";
import { publishPortfolio } from "serverActions/portfolio/publish";
import { mockPortfolioContent } from "utils/portfolio/mockPortfolio";
import { ErrorMessages } from "utils/errors";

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
    [
      "Anna Jónsdóttir",
      "Use only lowercase letters, numbers and single hyphens between words.",
    ],
    [
      "-anna",
      "Use only lowercase letters, numbers and single hyphens between words.",
    ],
    [
      "anna-",
      "Use only lowercase letters, numbers and single hyphens between words.",
    ],
    [
      "anna--smith",
      "Use only lowercase letters, numbers and single hyphens between words.",
    ],
    [
      "---",
      "Use only lowercase letters, numbers and single hyphens between words.",
    ],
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
          githubUrl: "ftp://github.com/student/project",
          figmaUrl: "javascript:alert(1)",
        },
        ...mockPortfolioContent.projects.slice(1),
      ],
      contact: {
        ...mockPortfolioContent.contact,
        linkedinUrl: "//example.com/profile",
        cvUrl: "mailto:anna@example.com",
        githubUrl: "ftp://github.com/student",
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
        "content.projects[0].githubUrl": [
          "Project 1: the GitHub link must start with http:// or https://.",
        ],
        "content.projects[0].figmaUrl": [
          "Project 1: the Figma link must start with http:// or https://.",
        ],
        "content.contact.linkedinUrl": [
          "Contact: the LinkedIn link must start with http:// or https://.",
        ],
        "content.contact.cvUrl": [
          "Contact: the CV link must start with http:// or https://.",
        ],
        "content.contact.githubUrl": [
          "Contact: the GitHub link must start with http:// or https://.",
        ],
      },
    });

    await expect(Portfolio.countDocuments()).resolves.toBe(0);
  });

  it("rejects malformed project URLs even when they start with https", async () => {
    const student = await createDummyUser();
    const [firstProject] = mockPortfolioContent.projects;
    if (
      firstProject.source === "guideReturn" ||
      firstProject.source === "groupShowcase"
    ) {
      throw new Error("Expected a custom project");
    }
    (auth as jest.Mock).mockResolvedValue({
      user: { id: student._id.toString() },
    });

    const result = await publishPortfolio({
      ...publishInput("malformed-links"),
      content: {
        ...mockPortfolioContent,
        projects: [
          {
            ...firstProject,
            liveUrl: "https://",
            githubUrl: "https://not a url",
            figmaUrl: "https://",
          },
        ],
      },
    });

    expect(result).toMatchObject({
      success: false,
      errors: {
        "content.projects[0].liveUrl": ["Project 1: the live link must be a valid http:// or https:// link."],
        "content.projects[0].githubUrl": ["Project 1: the GitHub link must be a valid http:// or https:// link."],
        "content.projects[0].figmaUrl": ["Project 1: the Figma link must be a valid http:// or https:// link."],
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

  it("saves the name and second line styles from the Theme step", async () => {
    const student = await createDummyUser();

    (auth as jest.Mock).mockResolvedValue({
      user: { id: student._id.toString() },
    });

    const textStyle = {
      nameStyle: "filled",
      nameFont: "spaceGrotesk",
      taglineFont: "instrumentSerif",
      taglineStyle: "italic",
    } as const;

    const result = await publishPortfolio({
      ...publishInput("anna-jonsdottir"),
      content: { ...mockPortfolioContent, ...textStyle },
    });

    expect(result).toMatchObject({ success: true, data: { content: textStyle } });
  });

  it("rejects a font that is not in the list", async () => {
    const student = await createDummyUser();

    (auth as jest.Mock).mockResolvedValue({
      user: { id: student._id.toString() },
    });

    const result = await publishPortfolio({
      ...publishInput("anna-jonsdottir"),
      content: {
        ...mockPortfolioContent,
        nameFont: "comic" as unknown as "inter",
      },
    });

    expect(result).toMatchObject({ success: false });
    await expect(Portfolio.countDocuments()).resolves.toBe(0);
  });

  it("publishes when the optional text fields are empty", async () => {
    const student = await createDummyUser();

    (auth as jest.Mock).mockResolvedValue({
      user: { id: student._id.toString() },
    });

    const firstMockProject = mockPortfolioContent.projects[0];
    if (
      firstMockProject.source === "guideReturn" ||
      firstMockProject.source === "groupShowcase"
    ) {
      throw new Error("Expected a custom project");
    }

    const result = await publishPortfolio({
      ...publishInput("anna-empty"),
      content: {
        ...mockPortfolioContent,
        profile: {
          ...mockPortfolioContent.profile,
          tagline: "",
        },
        availability: {
          ...mockPortfolioContent.availability,
          openToInternships: false,
          lookingFor: "",
        },
        projects: [
          {
            ...firstMockProject,
            description: "",
          },
        ],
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
        profile: {
          ...mockPortfolioContent.profile,
          name: "  ",
        },
      },
    });

    expect(result).toMatchObject({
      success: false,
      errors: {
        content: ["Add your name in the Profile step."],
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

  it("rejects a reference to a guide project submitted by someone else", async () => {
    const student = await createDummyUser();
    const otherStudent = await createDummyUser();
    const submission = await Return.create({
      projectUrl: "https://example.com/source",
      liveVersion: "https://example.com/live",
      projectName: "Other Student's project",
      comment: "A submitted guide project",
      owner: otherStudent._id,
      guide: new Types.ObjectId(),
    });
    (auth as jest.Mock).mockResolvedValue({
      user: { id: student._id.toString() },
    });

    const result = await publishPortfolio({
      ...publishInput("anna-jonsdottir"),
      content: {
        ...mockPortfolioContent,
        projects: [
          {
            id: "return-ref",
            source: "guideReturn",
            returnId: submission._id.toString(),
          },
        ],
      },
    });

    expect(result).toMatchObject({
      success: false,
      errors: {
        "content.projects[0].returnId": [
          "Select a project you submitted through a guide.",
        ],
      },
    });
    await expect(Portfolio.countDocuments()).resolves.toBe(0);
  });

  it("publishes an owned guide submission as a reference without copied project content", async () => {
    const student = await createDummyUser();
    const submission = await Return.create({
      projectUrl: "https://example.com/source",
      liveVersion: "https://example.com/live",
      projectName: "My submitted project",
      comment: "The project's description",
      owner: student._id,
      guide: new Types.ObjectId(),
    });
    (auth as jest.Mock).mockResolvedValue({
      user: { id: student._id.toString() },
    });

    const result = await publishPortfolio({
      ...publishInput("anna-jonsdottir"),
      content: {
        ...mockPortfolioContent,
        projects: [
          {
            id: "return-ref",
            source: "guideReturn",
            returnId: submission._id.toString(),
          },
        ],
      },
    });

    expect(result.success).toBe(true);
    const saved = await Portfolio.findOne({ studentId: student._id }).lean<{
      content: { projects: unknown[] };
    } | null>();
    expect(saved?.content.projects[0]).toEqual({
      id: "return-ref",
      source: "guideReturn",
      returnId: submission._id.toString(),
    });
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

    // Verify that no duplicate portfolio was created
    await expect(Portfolio.countDocuments()).resolves.toBe(1);

    // Verify that the original student still owns the portfolio
    const portfolio = await Portfolio.findOne({
      slug: "taken-slug",
    });

    expect(portfolio?.studentId.toString()).toBe(firstStudent._id.toString());

    // Verify that the second student has no portfolio
    await expect(
      Portfolio.findOne({ studentId: secondStudent._id }),
    ).resolves.toBeNull();
  });

  it("updates an existing portfolio without creating a duplicate", async () => {
    const student = await createDummyUser();

    (auth as jest.Mock).mockResolvedValue({
      user: { id: student._id.toString() },
    });

    const firstResult = await publishPortfolio(publishInput("anna-jonsdottir"));

    expect(firstResult.success).toBe(true);

    const secondResult = await publishPortfolio({
      ...publishInput("anna-jonsdottir"),
      content: {
        ...mockPortfolioContent,
        profile: {
          ...mockPortfolioContent.profile,
          headline: "Full Stack Developer",
        },
      },
    });

    expect(secondResult).toMatchObject({
      success: true,
      data: {
        slug: "anna-jonsdottir",
        content: {
          profile: {
            headline: "Full Stack Developer",
          },
        },
      },
    });

    await expect(Portfolio.countDocuments()).resolves.toBe(1);

    const portfolio = await Portfolio.findOne({
      studentId: student._id,
    });

    expect(portfolio?.content.profile.headline).toBe("Full Stack Developer");
  });
  it("accepts and saves valid HTTP and HTTPS links", async () => {
    const student = await createDummyUser();

    (auth as jest.Mock).mockResolvedValue({
      user: { id: student._id.toString() },
    });

    const [firstProject] = mockPortfolioContent.projects;
    if (
      firstProject.source === "guideReturn" ||
      firstProject.source === "groupShowcase"
    ) {
      throw new Error("Expected a custom project");
    }
    const content = {
      ...mockPortfolioContent,
      profile: {
        ...mockPortfolioContent.profile,
        photoUrl: "https://example.com/photo.jpg",
      },
      projects: [
        {
          ...firstProject,
          imageUrl: "https://example.com/project.jpg",
          liveUrl: "http://example.com/project",
          githubUrl: "https://github.com/student/project",
          figmaUrl: "  https://www.figma.com/design/example  ",
        },
      ],
      contact: {
        ...mockPortfolioContent.contact,
        linkedinUrl: "https://linkedin.com/in/student",
        githubUrl: "https://github.com/student",
        cvUrl: "https://example.com/cv.pdf",
      },
    };

    const result = await publishPortfolio({
      ...publishInput("valid-links"),
      content,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      const [savedProject] = result.data.content.projects;
      if (
        savedProject.source === "guideReturn" ||
        savedProject.source === "groupShowcase"
      ) {
        throw new Error("Expected a custom project");
      }
      expect(savedProject.figmaUrl).toBe("https://www.figma.com/design/example");
    }

    const portfolio = await Portfolio.findOne({
      studentId: student._id,
    });

    expect(portfolio?.content).toMatchObject({
      profile: {
        photoUrl: content.profile.photoUrl,
      },
      projects: [
        {
          imageUrl: content.projects[0].imageUrl,
          liveUrl: content.projects[0].liveUrl,
          githubUrl: content.projects[0].githubUrl,
          figmaUrl: "https://www.figma.com/design/example",
        },
      ],
      contact: {
        linkedinUrl: content.contact.linkedinUrl,
        githubUrl: content.contact.githubUrl,
        cvUrl: content.contact.cvUrl,
      },
    });

    await expect(Portfolio.countDocuments()).resolves.toBe(1);
  });

  it.each([undefined, "", "http://www.figma.com/design/example"])(
    "accepts optional Figma link %s",
    async (figmaUrl) => {
      const student = await createDummyUser();
      const [firstProject] = mockPortfolioContent.projects;
      if (
        firstProject.source === "guideReturn" ||
        firstProject.source === "groupShowcase"
      ) {
        throw new Error("Expected a custom project");
      }
      (auth as jest.Mock).mockResolvedValue({
        user: { id: student._id.toString() },
      });

      const result = await publishPortfolio({
        ...publishInput("figma-link"),
        content: {
          ...mockPortfolioContent,
          projects: [{ ...firstProject, figmaUrl }],
        },
      });

      expect(result.success).toBe(true);
      const portfolio = await Portfolio.findOne({ studentId: student._id });
      const savedProject = portfolio?.content.projects[0];
      if (
        savedProject?.source === "guideReturn" ||
        savedProject?.source === "groupShowcase"
      ) {
        throw new Error("Expected a custom project");
      }
      expect(savedProject?.figmaUrl).toBe(figmaUrl);
    }
  );
  it("publishes and saves a hidden portfolio", async () => {
    const student = await createDummyUser();

    (auth as jest.Mock).mockResolvedValue({
      user: { id: student._id.toString() },
    });

    const result = await publishPortfolio({
      ...publishInput("hidden-portfolio"),
      visibility: "hidden",
    });

    expect(result).toMatchObject({
      success: true,
      data: {
        slug: "hidden-portfolio",
        visibility: "hidden",
      },
    });

    const portfolio = await Portfolio.findOne({
      studentId: student._id,
    });

    expect(portfolio?.visibility).toBe("hidden");
    expect(portfolio?.slug).toBe("hidden-portfolio");

    await expect(Portfolio.countDocuments()).resolves.toBe(1);
  });
  it("changes an existing public portfolio to hidden", async () => {
    const student = await createDummyUser();

    (auth as jest.Mock).mockResolvedValue({
      user: { id: student._id.toString() },
    });

    const firstResult = await publishPortfolio(publishInput("anna-jonsdottir"));

    expect(firstResult).toMatchObject({
      success: true,
      data: {
        visibility: "public",
      },
    });

    const secondResult = await publishPortfolio({
      ...publishInput("anna-jonsdottir"),
      visibility: "hidden",
    });

    expect(secondResult).toMatchObject({
      success: true,
      data: {
        slug: "anna-jonsdottir",
        visibility: "hidden",
      },
    });

    const portfolio = await Portfolio.findOne({
      studentId: student._id,
    });

    expect(portfolio?.visibility).toBe("hidden");
    expect(portfolio?.slug).toBe("anna-jonsdottir");
    expect(portfolio?.content.profile.name).toBe(
      mockPortfolioContent.profile.name,
    );

    await expect(Portfolio.countDocuments()).resolves.toBe(1);
  });
  it("rejects students who are not logged in", async () => {
    (auth as jest.Mock).mockResolvedValue(null);

    const result = await publishPortfolio(publishInput("anna-jonsdottir"));

    expect(result).toMatchObject({
      success: false,
      message: ErrorMessages.NOT_LOGGED_IN,
    });

    await expect(Portfolio.countDocuments()).resolves.toBe(0);
  });
  it("rejects an invalid student ID", async () => {
    (auth as jest.Mock).mockResolvedValue({
      user: { id: "invalid-id" },
    });

    const result = await publishPortfolio(publishInput("anna-jonsdottir"));

    expect(result).toMatchObject({
      success: false,
      message: ErrorMessages.NOT_AUTHORIZED,
    });

    await expect(Portfolio.countDocuments()).resolves.toBe(0);
  });

  it("allows a student to publish a group showcase project they belong to", async () => {
    const student = await createDummyUser();
    const groupProject = await GroupProject.create({
      title: "Community project",
      startDate: new Date("2026-01-01T00:00:00.000Z"),
      endDate: new Date("2026-02-01T00:00:00.000Z"),
      status: "active",
      createdBy: student._id,
    });
    const team = await Team.create({
      project: groupProject._id,
      name: "Team Garden",
      members: [student._id],
      projectName: "Community Garden",
    });
    (auth as jest.Mock).mockResolvedValue({
      user: { id: student._id.toString() },
    });

    const result = await publishPortfolio({
      ...publishInput("anna-jonsdottir"),
      content: {
        ...mockPortfolioContent,
        projects: [
          {
            id: "group-showcase-project",
            source: "groupShowcase",
            teamId: team._id.toString(),
          },
        ],
      },
    });

    expect(result.success).toBe(true);
    const saved = await Portfolio.findOne({ slug: "anna-jonsdottir" }).lean<{
      content: { projects: unknown[] };
    } | null>();
    expect(saved?.content.projects).toEqual([
      {
        id: "group-showcase-project",
        source: "groupShowcase",
        teamId: team._id.toString(),
      },
    ]);
  });

  it("rejects a group showcase project belonging to another student", async () => {
    const student = await createDummyUser();
    const teammate = await createDummyUser();
    const groupProject = await GroupProject.create({
      title: "Community project",
      startDate: new Date("2026-01-01T00:00:00.000Z"),
      endDate: new Date("2026-02-01T00:00:00.000Z"),
      status: "active",
      createdBy: teammate._id,
    });
    const team = await Team.create({
      project: groupProject._id,
      name: "Team Garden",
      members: [teammate._id],
      projectName: "Community Garden",
    });
    (auth as jest.Mock).mockResolvedValue({
      user: { id: student._id.toString() },
    });

    const result = await publishPortfolio({
      ...publishInput("anna-jonsdottir"),
      content: {
        ...mockPortfolioContent,
        projects: [
          {
            id: "foreign-group-project",
            source: "groupShowcase",
            teamId: team._id.toString(),
          },
        ],
      },
    });

    expect(result).toMatchObject({
      success: false,
      errors: {
        "content.projects[0].teamId": [
          "Select a group project you belong to that is on the public showcase.",
        ],
      },
    });
    await expect(Portfolio.countDocuments()).resolves.toBe(0);
  });
});
