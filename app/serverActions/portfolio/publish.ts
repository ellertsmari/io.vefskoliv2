"use server";

import { auth } from "../../../auth";
import { Types } from "mongoose";
import { z, ZodError } from "zod";
import { Portfolio } from "models/portfolio";
import type { PortfolioContent } from "types/portfolioTypes";
import { optionalUrl } from "serverActions/groups/optionalUrl";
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
    name: z.string().trim().min(1, { message: "Add your name in the Profile step." }),
    headline: z.string().trim().min(1, { message: "Add your role / headline in the Profile step." }),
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
      title: z.string().trim().min(1, { message: "Every project needs a title (Projects step)." }),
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
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
});

const publishPortfolioSchema = z.object({
  content: portfolioContentSchema,
  slug: z
    .string()
    .min(3, { message: "The address must be at least 3 characters." })
    .max(60, { message: "The address can be at most 60 characters." })
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, {
      message:
        "Use only lowercase letters, numbers and single hyphens between words.",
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
    label: string;
    link: string;
    setValue: (value: string) => void;
  }> = [];

  if (typeof content.profile.photoUrl === "string") {
    linksToValidate.push({
      field: "content.profile.photoUrl",
      label: "Profile: the profile photo link",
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
        label: `Project ${index + 1}: the image link`,
        link: project.imageUrl,
        setValue: (value) => {
          project.imageUrl = value;
        },
      });
    }

    if (typeof project.liveUrl === "string") {
      linksToValidate.push({
        field: `content.projects[${index}].liveUrl`,
        label: `Project ${index + 1}: the live link`,
        link: project.liveUrl,
        setValue: (value) => {
          project.liveUrl = value;
        },
      });
    }

    if (typeof project.githubUrl === "string") {
      linksToValidate.push({
        field: `content.projects[${index}].githubUrl`,
        label: `Project ${index + 1}: the GitHub link`,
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
      label: "Contact: the LinkedIn link",
      link: content.contact.linkedinUrl,
      setValue: (value) => {
        content.contact.linkedinUrl = value;
      },
    });
  }

  if (typeof content.contact.githubUrl === "string") {
    linksToValidate.push({
      field: "content.contact.githubUrl",
      label: "Contact: the GitHub link",
      link: content.contact.githubUrl,
      setValue: (value) => {
        content.contact.githubUrl = value;
      },
    });
  }

  if (typeof content.contact.cvUrl === "string") {
    linksToValidate.push({
      field: "content.contact.cvUrl",
      label: "Contact: the CV link",
      link: content.contact.cvUrl,
      setValue: (value) => {
        content.contact.cvUrl = value;
      },
    });
  }

  const invalidLinks: Array<{ field: string; label: string }> = [];
  for (const { field, label, link, setValue } of linksToValidate) {
    const parsedLink = optionalUrl.safeParse(link);
    if (!parsedLink.success) {
      invalidLinks.push({ field, label });
    } else {
      setValue(parsedLink.data);
    }
  }

  if (invalidLinks.length > 0) {
    return invalidInput(
      new ZodError(
        invalidLinks.map(({ field, label }) => ({
          code: z.ZodIssueCode.custom,
          path: [field],
          message: `${label} must start with http:// or https://.`,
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
