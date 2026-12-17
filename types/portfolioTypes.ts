import type { Types } from "mongoose";

/*
Portfolio theme options
 */
export type PortfolioTheme =
  | "editorial"
  | "minimal"
  | "studio";

/* How the last name looks in the hero: outlined (today's look) or filled */
export type PortfolioNameStyle = "outline" | "filled";

/* The second line: upright or italic */
export type PortfolioTaglineStyle = "regular" | "italic";

/* Fonts a student can pick. Two short lists: the second line only gets fonts
   with a real italic. They are loaded in app/components/portfolio/view/fonts.ts */
export type PortfolioNameFont = "inter" | "spaceGrotesk" | "fraunces";
export type PortfolioTaglineFont = "dmSerif" | "instrumentSerif" | "fraunces";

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

  /* Name and second line styles from the Theme step.
     All optional: empty keeps today's look, so old portfolios don't change.
     The second line uses the accent colour. */
  nameStyle?: PortfolioNameStyle; // empty = "outline"
  nameFont?: PortfolioNameFont; // empty = "inter"
  taglineFont?: PortfolioTaglineFont; // empty = "dmSerif"
  taglineStyle?: PortfolioTaglineStyle; // empty = "regular"
};

/* The fields the Theme step changes with updateTextStyle */
export type PortfolioTextStyle = Pick<
  PortfolioContent,
  "nameStyle" | "nameFont" | "taglineFont" | "taglineStyle"
>;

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
