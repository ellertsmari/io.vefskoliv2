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
} from "types/portfolioTypes";
import { getStudentGuideReturns } from "./guideReturns";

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

    const content: PublicPortfolioContent = {
      ...portfolio.content,
      projects: portfolio.content.projects.map((project) =>
        project.source === "guideReturn"
          ? { id: project.id, source: "guideReturn" }
          : project
      ),
    };

    return Object.keys(resolvedReturns).length > 0
      ? { content, resolvedReturns }
      : { content };
  } catch (error) {
    console.error("[getPublicPortfolio]", error);
    return null;
  }
}
