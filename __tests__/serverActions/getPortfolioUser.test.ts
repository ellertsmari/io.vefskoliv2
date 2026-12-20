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
import { getPortfolioUser } from "serverActions/portfolio/getPortfolioUser";

jest.mock("../../auth", () => ({
  auth: jest.fn(),
}));

describe("getPortfolioUser", () => {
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

  it("returns null when nobody is signed in", async () => {
    (auth as jest.Mock).mockResolvedValue(null);
    expect(await getPortfolioUser()).toBeNull();
  });

  it("returns null for an invalid user ID", async () => {
    (auth as jest.Mock).mockResolvedValue({ user: { id: "invalid-id" } });
    expect(await getPortfolioUser()).toBeNull();
  });

  it("returns the signed-in student's name and picture", async () => {
    const student = await createDummyUser("user", {
      name: "Anna Jónsdóttir",
      avatarUrl: "data:image/png;base64,AAAA",
    });
    (auth as jest.Mock).mockResolvedValue({ user: { id: student.id } });

    expect(await getPortfolioUser()).toEqual({
      name: "Anna Jónsdóttir",
      avatarUrl: "data:image/png;base64,AAAA",
    });
  });

  it("returns a null picture when the student has none", async () => {
    const student = await createDummyUser("user", { name: "Björn" });
    await student.updateOne({ $unset: { avatarUrl: 1 } });
    (auth as jest.Mock).mockResolvedValue({ user: { id: student.id } });

    expect(await getPortfolioUser()).toEqual({ name: "Björn", avatarUrl: null });
  });
});
