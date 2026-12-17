import type { Types } from "mongoose";

/*
Portfolio theme options
 */
export type PortfolioTheme =
  | "editorial"
  | "minimal"
  | "studio";

export type CustomPortfolioProject = {
  id: string;
  source?: "custom";
  title: string;
  description: string;
  imageUrl: string | null; // URL from the existing upload
  technologies: string[];
  // Optional project links
  liveUrl?: string;
  githubUrl?: string;
  figmaUrl?: string;
};

export type GuideReturnPortfolioProject = {
  id: string;
  source: "guideReturn";
  returnId: string;
};

export type GroupShowcasePortfolioProject = {
  id: string;
  source: "groupShowcase";
  teamId: string;
};

export type PortfolioProject =
  | CustomPortfolioProject
  | GuideReturnPortfolioProject
  | GroupShowcasePortfolioProject;

export type ResolvedGuideReturn = {
  title: string;
  description: string;
  imageUrl: string | null;
  projectUrl: string;
  liveVersion: string;
};

export type ResolvedGroupShowcaseProject = {
  title: string;
  description: string;
  imageUrl: string | null;
  liveUrl: string;
  githubUrl: string;
  figmaUrl: string;
  memberNames: string[];
  showcaseUrl: string;
};

export type GroupShowcaseProjectOption = ResolvedGroupShowcaseProject & {
  teamId: string;
};

export type GuideReturnResolutionStatus = "loading" | "error";

export type PublicGuideReturnProject = {
  id: string;
  source: "guideReturn";
};

export type PublicGroupShowcaseProject = {
  id: string;
  source: "groupShowcase";
};

export type PublicPortfolioProject =
  | CustomPortfolioProject
  | PublicGuideReturnProject
  | PublicGroupShowcaseProject;

/**
 * PortfolioContent
 * The information students can edit.
 * Shared between the draft and published portfolio.
 */
export type PortfolioContent = {
  profile: {
    name: string;
    headline: string;
    tagline: string;
    about: string;
    photoUrl: string | null;
    location: string;
    skills: string[];
    languages: string[];
  };

  availability: {
    openToInternships: boolean;
    availableFrom: Date;
    lookingFor: string;
  };

  projects: PortfolioProject[];

  contact: {
    email?: string;
    linkedinUrl?: string;
    githubUrl?: string;
    cvUrl?: string;
  };

  theme: PortfolioTheme;

  /* The CV button and the tagline. Empty means the default orange. */
  accentColor?: string;
};

export type PublicPortfolioContent = Omit<PortfolioContent, "projects"> & {
  projects: PublicPortfolioProject[];
};

/**
 * LocalDraft
 *
 * Stored in the student's browser.
 * Date values are ISO strings in localStorage.
 */
export type LocalDraft = {
  content: PortfolioContent;
  savedAt: string;
  themeVisited?: boolean;
  basedOn: string | null;
};

/**
 * Portfolio
 *
 * Published portfolio stored in the
 * MongoDB "portfolios" collection.
 */
export type Portfolio = {
  _id: Types.ObjectId;
  studentId: Types.ObjectId;
  slug: string;
  visibility: "public" | "hidden";
  publishedAt: Date;
  updatedAt: Date;
  content: PortfolioContent;
};

/**
 * PublicPortfolio
 *
 * Contains only the information needed
 * to display the portfolio.
 *
 * No database IDs or internal metadata.
 */
export type PublicPortfolio = {
  content: PublicPortfolioContent;
  resolvedReturns?: Record<string, ResolvedGuideReturn>;
  resolvedShowcaseProjects?: Record<string, ResolvedGroupShowcaseProject>;
};
