jest.mock("models/autoConnect", () => ({}));

import { Types } from "mongoose";
import { Portfolio } from "models/portfolio";

const createPortfolio = () =>
  new Portfolio({
    studentId: new Types.ObjectId(),
    slug: "test-student",
    publishedAt: new Date("2026-01-01"),
    content: {
      profile: {
        name: "Test Student",
        headline: "Frontend Developer",
      },
      availability: {
        availableFrom: new Date("2026-01-01"),
      },
      contact: {},
    },
  });

describe("Portfolio model", () => {
  it("validates a portfolio with valid content", () => {
    const portfolio = createPortfolio();

    expect(portfolio.validateSync()).toBeUndefined();
  });

  it("defaults visibility to hidden", () => {
    const portfolio = createPortfolio();

    expect(portfolio.visibility).toBe("hidden");
  });

  it("defaults theme to editorial", () => {
    const portfolio = createPortfolio();

    expect(portfolio.content.theme).toBe("editorial");
  });
  it("requires a profile name", () => {
    const portfolio = createPortfolio();

    portfolio.content.profile.name = "";

    const error = portfolio.validateSync();

    expect(error?.errors["content.profile.name"]).toBeDefined();
  });

  it("requires a profile headline", () => {
    const portfolio = createPortfolio();

    portfolio.content.profile.headline = "";

    const error = portfolio.validateSync();

    expect(error?.errors["content.profile.headline"]).toBeDefined();
  });
  it("allows an empty tagline and lookingFor", () => {
    const portfolio = createPortfolio();

    portfolio.content.profile.tagline = "";
    portfolio.content.availability.lookingFor = "";

    expect(portfolio.validateSync()).toBeUndefined();
  });

  it("defaults optional text fields to empty strings", () => {
    const portfolio = createPortfolio();

    expect(portfolio.content.profile.tagline).toBe("");
    expect(portfolio.content.profile.about).toBe("");
    expect(portfolio.content.profile.location).toBe("");
    expect(portfolio.content.availability.lookingFor).toBe("");
  });
  it("normalizes the slug to lowercase and trims whitespace", () => {
    const portfolio = createPortfolio();

    portfolio.slug = "  Test-Student  ";

    expect(portfolio.slug).toBe("test-student");
  });
  it("defines a unique index for the slug", () => {
    expect(Portfolio.schema.indexes()).toEqual(
      expect.arrayContaining([
        [{ slug: 1 }, expect.objectContaining({ unique: true })],
      ]),
    );
  });

  it("defines a unique index for the studentId", () => {
    expect(Portfolio.schema.indexes()).toEqual(
      expect.arrayContaining([
        [{ studentId: 1 }, expect.objectContaining({ unique: true })],
      ]),
    );
  });
  it("rejects an invalid visibility", () => {
    const portfolio = createPortfolio();

    portfolio.set("visibility", "invalid");

    const error = portfolio.validateSync();

    expect(error?.errors["visibility"]).toBeDefined();
  });

  it("rejects an invalid theme", () => {
    const portfolio = createPortfolio();

    portfolio.set("content.theme", "invalid");

    const error = portfolio.validateSync();

    expect(error?.errors["content.theme"]).toBeDefined();
  });
});
