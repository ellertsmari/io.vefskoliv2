/**
 * @jest-environment node
 */

import {
  clearDatabase,
  closeDatabase,
  connect,
  createDummyUser,
} from "../__mocks__/mongoHandler";

import { auth } from "../../auth";
import { Guide } from "models/guide";
import { Return } from "models/return";
import { getMyGuideReturns } from "serverActions/portfolio/getMyGuideReturns";

jest.mock("../../auth", () => ({
  auth: jest.fn(),
}));

describe("getMyGuideReturns", () => {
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

  it("returns requested submissions owned by the signed-in student", async () => {
    const student = await createDummyUser();
    const otherStudent = await createDummyUser();
    const guide = await Guide.create({
      category: "design",
      title: "Web design",
      description: "Create a web design project.",
      knowledge: [],
      skills: [],
      resources: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      themeIdea: { title: "Portfolio", description: "Design a portfolio page." },
      topicsList: "HTML, CSS",
      module: { title: "Module 2", number: 2 },
      classes: [],
      order: 1,
      references: [],
    });
    const ownReturn = await Return.create({
      projectUrl: "https://example.com/source",
      liveVersion: "https://example.com/live",
      pictureUrl: "https://example.com/project.png",
      projectName: "My project",
      comment: "A project I submitted",
      owner: student._id,
      guide: guide._id,
    });
    const anotherOwnReturn = await Return.create({
      projectUrl: "https://example.com/another-source",
      liveVersion: "https://example.com/another-live",
      projectName: "Another one of my projects",
      comment: "Another submission by the signed-in student",
      owner: student._id,
      guide: guide._id,
    });
    await Return.create({
      projectUrl: "https://example.com/other-source",
      liveVersion: "https://example.com/other-live",
      projectName: "Another student's project",
      comment: "Not available in this picker",
      owner: otherStudent._id,
      guide: guide._id,
    });
    (auth as jest.Mock).mockResolvedValue({
      user: { id: student._id.toString() },
    });

    const result = await getMyGuideReturns([ownReturn._id.toString()]);

    expect(result).toMatchObject({
      success: true,
      data: [
        {
          id: ownReturn._id.toString(),
          projectName: "My project",
          guideTitle: "Web design",
          moduleNumber: 2,
          description: "A project I submitted",
          imageUrl: "https://example.com/project.png",
          projectUrl: "https://example.com/source",
          liveVersion: "https://example.com/live",
        },
      ],
    });

    const allResults = await getMyGuideReturns();
    expect(allResults.success).toBe(true);
    if (!allResults.success) throw new Error("Expected submitted projects");
    expect(allResults.data.map((item) => item.id)).toEqual(
      expect.arrayContaining([
        ownReturn._id.toString(),
        anotherOwnReturn._id.toString(),
      ])
    );
  });
});
