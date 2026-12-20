"use client";

import { useEffect, useMemo, useState } from "react";
import { getMyGuideReturns } from "serverActions/portfolio/getMyGuideReturns";
import type { StudentGuideReturn } from "serverActions/portfolio/guideReturns";
import type {
  GuideReturnResolutionStatus,
  PortfolioProject,
  ResolvedGuideReturn,
} from "types/portfolioTypes";

type LookupState = {
  key: string;
  status: GuideReturnResolutionStatus | "loaded";
  guideReturns: StudentGuideReturn[];
  error: string | null;
};

type GuideReturnResolution = {
  resolvedReturns: Record<string, ResolvedGuideReturn>;
  status: GuideReturnResolutionStatus | "loaded";
  error: string | null;
};

export function useGuideReturnResolution(
  projects: PortfolioProject[]
): GuideReturnResolution {
  const referenceKey = projects
    .flatMap((project) =>
      project.source === "guideReturn" ? [project.returnId] : []
    )
    .join(",");
  const [lookup, setLookup] = useState<LookupState>({
    key: "",
    status: "loaded",
    guideReturns: [],
    error: null,
  });
  const currentLookup: LookupState =
    lookup.key === referenceKey
      ? lookup
      : {
          key: referenceKey,
          status: referenceKey ? "loading" : "loaded",
          guideReturns: [],
          error: null,
        };

  useEffect(() => {
    let active = true;

    if (!referenceKey) {
      return () => {
        active = false;
      };
    }

    getMyGuideReturns(referenceKey.split(","))
      .then((result) => {
        if (!active) return;
        setLookup(
          result.success
            ? {
                key: referenceKey,
                status: "loaded",
                guideReturns: result.data,
                error: null,
              }
            : {
                key: referenceKey,
                status: "error",
                guideReturns: [],
                error: result.message,
              }
        );
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.error("Could not resolve portfolio submissions:", error);
        setLookup({
          key: referenceKey,
          status: "error",
          guideReturns: [],
          error: "Could not load your submitted projects.",
        });
      });

    return () => {
      active = false;
    };
  }, [referenceKey]);

  const resolvedReturns = useMemo(() => {
    const returnsById = new Map(
      currentLookup.guideReturns.map((guideReturn) => [
        guideReturn.id,
        guideReturn,
      ])
    );
    return projects.reduce<Record<string, ResolvedGuideReturn>>(
      (resolved, project) => {
        if (project.source !== "guideReturn") return resolved;
        const guideReturn = returnsById.get(project.returnId);
        if (guideReturn) {
          resolved[project.id] = {
            title: guideReturn.projectName,
            description: guideReturn.description,
            imageUrl: guideReturn.imageUrl,
            projectUrl: guideReturn.projectUrl,
            liveVersion: guideReturn.liveVersion,
          };
        }
        return resolved;
      },
      {}
    );
  }, [currentLookup.guideReturns, projects]);

  return {
    resolvedReturns,
    status: currentLookup.status,
    error: currentLookup.error,
  };
}
