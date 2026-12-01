"use server";

import { auth } from "../../../auth";
import { Types } from "mongoose";
import { z, ZodError } from "zod";
import { Portfolio } from "models/portfolio";
import type { PortfolioContent } from "types/portfolioTypes";
import { optionalUrl } from "serverActions/groups/updateTeamHub";
import {
  type ActionResult,
  ErrorMessages,
  failure,
  handleActionError,
  invalidInput,
  success,
} from "utils/errors";
import type { MyPortfolioData } from "serverActions/portfolio/getMyPortfolio";

const portfolioContentSchema = z.object({
  profile: z.object({
    name: z.string(),
    headline: z.string(),
    tagline: z.string(),
    about: z.string(),
    photoUrl: z.string().nullable(),
    location: z.string(),
    skills: z.array(z.string()),
    languages: z.array(z.string()),
  }),
  availability: z.object({
    openToInternships: z.boolean(),
    availableFrom: z.date(),
    lookingFor: z.string(),
  }),
  projects: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      description: z.string(),
      imageUrl: z.string().nullable(),
      technologies: z.array(z.string()),
      liveUrl: z.string().optional(),
      githubUrl: z.string().optional(),
    })
  ),
  contact: z.object({
    email: z.string().optional(),
    linkedinUrl: z.string().optional(),
    githubUrl: z.string().optional(),
    cvUrl: z.string().optional(),
  }),
  theme: z.enum(["editorial", "minimal", "studio"]),
  accentColor: z.string().optional(),
});

const publishPortfolioSchema = z.object({
  content: portfolioContentSchema,
  slug: z
    .string()
    .regex(/^[a-z0-9-]+$/, {
      message: "Slug must contain only lowercase letters, numbers, and hyphens.",
    }),
  visibility: z.enum(["public", "hidden"]),
});

export type PublishPortfolioInput = z.input<typeof publishPortfolioSchema>;

type StoredPortfolioData = {
  content: PortfolioContent;
  slug: string;
  visibility: "public" | "hidden";
  publishedAt: Date;
  updatedAt: Date;
};

function hasSlugKey(value: unknown): boolean {
  return typeof value === "object" && value !== null && "slug" in value;
}

function isDuplicateSlugError(error: unknown): boolean {
  if (
    typeof error !== "object" ||
    error === null ||
    !("code" in error) ||
    error.code !== 11000
  ) {
    return false;
  }

  if ("keyPattern" in error && hasSlugKey(error.keyPattern)) {
    return true;
  }
  if ("keyValue" in error && hasSlugKey(error.keyValue)) {
    return true;
  }

  return (
    "message" in error &&
    typeof error.message === "string" &&
    error.message.includes("slug_1")
  );
}

function duplicateSlugResult(): ActionResult<never> {
  return invalidInput(
    new ZodError([
      {
        code: z.ZodIssueCode.custom,
        path: ["slug"],
        message: "This portfolio URL is already in use.",
      },
    ])
  );
}

export async function publishPortfolio(
  data: PublishPortfolioInput
): Promise<ActionResult<MyPortfolioData>> {
  const session = await auth();
  const studentId = session?.user?.id;

  if (!studentId) {
    return failure(ErrorMessages.NOT_LOGGED_IN);
  }

  if (!Types.ObjectId.isValid(studentId)) {
    return failure(ErrorMessages.NOT_AUTHORIZED);
  }

  const validated = publishPortfolioSchema.safeParse(data);
  if (!validated.success) {
    return invalidInput(validated.error);
  }

  const content = validated.data.content;
  const linksToValidate: Array<{
    field: string;
    link: string;
    setValue: (value: string) => void;
  }> = [];

  if (typeof content.profile.photoUrl === "string") {
    linksToValidate.push({
      field: "content.profile.photoUrl",
      link: content.profile.photoUrl,
      setValue: (value) => {
        content.profile.photoUrl = value;
      },
    });
  }

  content.projects.forEach((project, index) => {
    if (typeof project.imageUrl === "string") {
      linksToValidate.push({
        field: `content.projects[${index}].imageUrl`,
        link: project.imageUrl,
        setValue: (value) => {
          project.imageUrl = value;
        },
      });
    }

    if (typeof project.liveUrl === "string") {
      linksToValidate.push({
        field: `content.projects[${index}].liveUrl`,
        link: project.liveUrl,
        setValue: (value) => {
          project.liveUrl = value;
        },
      });
    }

    if (typeof project.githubUrl === "string") {
      linksToValidate.push({
        field: `content.projects[${index}].githubUrl`,
        link: project.githubUrl,
        setValue: (value) => {
          project.githubUrl = value;
        },
      });
    }
  });

  if (typeof content.contact.linkedinUrl === "string") {
    linksToValidate.push({
      field: "content.contact.linkedinUrl",
      link: content.contact.linkedinUrl,
      setValue: (value) => {
        content.contact.linkedinUrl = value;
      },
    });
  }

  if (typeof content.contact.githubUrl === "string") {
    linksToValidate.push({
      field: "content.contact.githubUrl",
      link: content.contact.githubUrl,
      setValue: (value) => {
        content.contact.githubUrl = value;
      },
    });
  }

  if (typeof content.contact.cvUrl === "string") {
    linksToValidate.push({
      field: "content.contact.cvUrl",
      link: content.contact.cvUrl,
      setValue: (value) => {
        content.contact.cvUrl = value;
      },
    });
  }

  const invalidLinks: Array<{ field: string; link: string }> = [];
  for (const { field, link, setValue } of linksToValidate) {
    const parsedLink = optionalUrl.safeParse(link);
    if (!parsedLink.success) {
      invalidLinks.push({ field, link });
    } else {
      setValue(parsedLink.data);
    }
  }

  if (invalidLinks.length > 0) {
    return invalidInput(
      new ZodError(
        invalidLinks.map(({ field, link }) => ({
          code: z.ZodIssueCode.custom,
          path: [field],
          message: `Invalid link: ${link}`,
        }))
      )
    );
  }

  try {
    const portfolio = await Portfolio.findOneAndUpdate(
      { studentId: new Types.ObjectId(studentId) },
      {
        $set: {
          content,
          slug: validated.data.slug,
          visibility: validated.data.visibility,
          publishedAt: new Date(),
        },
      },
      { new: true, upsert: true, runValidators: true }
    ).lean<StoredPortfolioData | null>();

    if (!portfolio) {
      return failure(ErrorMessages.FAILED_TO_UPDATE("portfolio"));
    }

    return success({
      content: {
        ...portfolio.content,
        availability: {
          ...portfolio.content.availability,
          availableFrom:
            portfolio.content.availability.availableFrom.toISOString(),
        },
      },
      slug: portfolio.slug,
      visibility: portfolio.visibility,
      publishedAt: portfolio.publishedAt.toISOString(),
      updatedAt: portfolio.updatedAt.toISOString(),
    });
  } catch (error) {
    if (isDuplicateSlugError(error)) {
      return duplicateSlugResult();
    }

    return handleActionError(
      "publishPortfolio",
      error,
      ErrorMessages.FAILED_TO_UPDATE("portfolio")
    );
  }
}
