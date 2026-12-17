"use client";

import { useEffect, useMemo, useState } from "react";
import { getMyShowcaseTeams } from "serverActions/portfolio/getMyShowcaseTeams";
import type {
  GroupShowcaseProjectOption,
  PortfolioProject,
  ResolvedGroupShowcaseProject,
} from "types/portfolioTypes";

type LookupState = {
  key: string;
  teams: GroupShowcaseProjectOption[];
  status: "loading" | "error" | "loaded";
  error: string | null;
};

export function useShowcaseProjectResolution(projects: PortfolioProject[]) {
  const teamIds = projects.flatMap((project) =>
    project.source === "groupShowcase" ? [project.teamId] : []
  );
  const referenceKey = [...new Set(teamIds)].join(",");
  const [lookup, setLookup] = useState<LookupState>({
    key: "",
    teams: [],
    status: "loaded",
    error: null,
  });
  const currentLookup: LookupState =
    lookup.key === referenceKey
      ? lookup
      : {
          key: referenceKey,
          teams: [],
          status: referenceKey ? "loading" : "loaded",
          error: null,
        };

  useEffect(() => {
    let active = true;

    if (!referenceKey) {
      return () => {
        active = false;
      };
    }

    getMyShowcaseTeams(referenceKey.split(","))
      .then((result) => {
        if (!active) return;
        setLookup(
          result.success
            ? {
                key: referenceKey,
                teams: result.data,
                status: "loaded",
                error: null,
              }
            : {
                key: referenceKey,
                teams: [],
                status: "error",
                error: result.message,
              }
        );
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.error("Could not resolve portfolio group projects:", error);
        setLookup({
          key: referenceKey,
          teams: [],
          status: "error",
          error: "Could not load your group projects.",
        });
      });

    return () => {
      active = false;
    };
  }, [referenceKey]);

  const resolvedShowcaseProjects = useMemo(() => {
    const teamsById = new Map(
      currentLookup.teams.map((team) => [team.teamId, team])
    );
    return projects.reduce<Record<string, ResolvedGroupShowcaseProject>>(
      (resolved, project) => {
        if (project.source !== "groupShowcase") return resolved;
        const team = teamsById.get(project.teamId);
        if (!team) return resolved;
        resolved[project.id] = {
          title: team.title,
          description: team.description,
          imageUrl: team.imageUrl,
          liveUrl: team.liveUrl,
          githubUrl: team.githubUrl,
          figmaUrl: team.figmaUrl,
          memberNames: team.memberNames,
          showcaseUrl: team.showcaseUrl,
        };
        return resolved;
      },
      {}
    );
  }, [currentLookup.teams, projects]);

  return {
    resolvedShowcaseProjects,
    status: currentLookup.status,
    error: currentLookup.error,
  };
}
