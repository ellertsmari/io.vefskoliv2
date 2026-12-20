// Deliberately not "use server": read by the server page only,
// an action would let any browser call it directly.
import { Types } from "mongoose";
import { Portfolio } from "models/portfolio";
import { auth } from "../../../auth";
import type {
  PortfolioContent,
  PublicPortfolioContent,
  PublicPortfolio,
  ResolvedGuideReturn,
  ResolvedGroupShowcaseProject,
} from "types/portfolioTypes";
import { getStudentGuideReturns } from "./guideReturns";
import { getEligibleShowcaseTeams } from "./showcaseTeams";

/**
 * The portfolio at /portfolio/<slug>, or null.
 * A hidden portfolio is returned only to its owner.
 */
export async function getPublicPortfolio(slug: string): Promise<PublicPortfolio | null> {
  let portfolio:
    | {
        content: PortfolioContent;
        visibility: "public" | "hidden";
        studentId: Types.ObjectId;
      }
    | null;

  try {
    portfolio = await Portfolio.findOne({ slug: slug.toLowerCase() })
      .select("content visibility studentId")
      .lean<{
        content: PortfolioContent;
        visibility: "public" | "hidden";
        studentId: Types.ObjectId;
      } | null>();

    if (!portfolio) return null;

    if (portfolio.visibility === "hidden") {
      const session = await auth();
      const isOwner = session?.user?.id === portfolio.studentId.toString();
      if (!isOwner) return null;
    }

    const references = portfolio.content.projects.flatMap((project) =>
      project.source === "guideReturn"
        ? [{ projectId: project.id, returnId: project.returnId }]
        : []
    );
    const showcaseReferences = portfolio.content.projects.flatMap((project) =>
      project.source === "groupShowcase"
        ? [{ projectId: project.id, teamId: project.teamId }]
        : []
    );
    const referencedReturnIds = new Set(
      references.map((reference) => reference.returnId)
    );
    const resolvedReturns: Record<string, ResolvedGuideReturn> = {};

    if (referencedReturnIds.size > 0) {
      const studentReturns = await getStudentGuideReturns(
        portfolio.studentId.toString(),
        [...referencedReturnIds]
      );
      const returnsById = new Map(studentReturns.map((item) => [item.id, item]));
      for (const reference of references) {
        const item = returnsById.get(reference.returnId);
        if (!item) continue;
        resolvedReturns[reference.projectId] = {
          title: item.projectName,
          description: item.description,
          imageUrl: item.imageUrl,
          projectUrl: item.projectUrl,
          liveVersion: item.liveVersion,
        };
      }
    }

    const resolvedShowcaseProjects: Record<
      string,
      ResolvedGroupShowcaseProject
    > = {};
    if (showcaseReferences.length > 0) {
      const teams = await getEligibleShowcaseTeams(
        portfolio.studentId.toString(),
        [...new Set(showcaseReferences.map((reference) => reference.teamId))]
      );
      const teamsById = new Map(teams.map((team) => [team.teamId, team]));
      for (const reference of showcaseReferences) {
        const team = teamsById.get(reference.teamId);
        if (!team) continue;
        resolvedShowcaseProjects[reference.projectId] = {
          title: team.title,
          description: team.description,
          imageUrl: team.imageUrl,
          liveUrl: team.liveUrl,
          githubUrl: team.githubUrl,
          figmaUrl: team.figmaUrl,
          memberNames: team.memberNames,
          showcaseUrl: team.showcaseUrl,
        };
      }
    }

    const content: PublicPortfolioContent = {
      ...portfolio.content,
      projects: portfolio.content.projects.map((project) => {
        if (project.source === "guideReturn") {
          return { id: project.id, source: "guideReturn" };
        }
        if (project.source === "groupShowcase") {
          return { id: project.id, source: "groupShowcase" };
        }
        return project;
      }),
    };

    return {
      content,
      ...(Object.keys(resolvedReturns).length > 0 ? { resolvedReturns } : {}),
      ...(Object.keys(resolvedShowcaseProjects).length > 0
        ? { resolvedShowcaseProjects }
        : {}),
    };
  } catch (error) {
    console.error("[getPublicPortfolio]", error);
    return null;
  }
}
