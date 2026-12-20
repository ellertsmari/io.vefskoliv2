import { Types } from "mongoose";
import { GroupProject } from "models/groupProject";
import { Team } from "models/team";
import { teamShowcaseConsent } from "serverActions/groups/helpers";
import type {
  GroupShowcaseProjectOption,
  ResolvedGroupShowcaseProject,
} from "types/portfolioTypes";

type PopulatedShowcaseTeam = {
  _id: Types.ObjectId;
  project: Types.ObjectId;
  projectName?: string;
  projectDescription?: string;
  coverImage?: string;
  links?: {
    website?: string;
    github?: string;
    figma?: string;
  };
  members?: { _id: Types.ObjectId; name?: string }[];
  showcaseConsents?: { user: Types.ObjectId; name: boolean }[];
};

/**
 * Fetch only public showcase details for teams the given student belongs to.
 * The same resolver is used for the builder and public portfolios so names
 * always follow the team's current showcase-consent settings.
 */
export async function getEligibleShowcaseTeams(
  studentId: string,
  teamIds?: string[]
): Promise<GroupShowcaseProjectOption[]> {
  if (teamIds?.length === 0) return [];

  const filter: Record<string, unknown> = {
    members: new Types.ObjectId(studentId),
    projectName: { $exists: true, $nin: ["", null] },
  };
  if (teamIds) {
    const validIds = teamIds.filter(Types.ObjectId.isValid);
    if (validIds.length === 0) return [];
    filter._id = { $in: validIds.map((id) => new Types.ObjectId(id)) };
  }

  const teams = await Team.find(filter, {
    _id: 1,
    project: 1,
    projectName: 1,
    projectDescription: 1,
    coverImage: 1,
    links: 1,
    members: 1,
    showcaseConsents: 1,
  })
    .populate("members", "name")
    .lean<PopulatedShowcaseTeam[]>();

  if (teams.length === 0) return [];

  const projects = await GroupProject.find(
    {
      _id: { $in: teams.map((team) => team.project) },
      status: { $in: ["active", "archived"] },
    },
    { _id: 1 }
  ).lean<{ _id: Types.ObjectId }[]>();
  const eligibleProjectIds = new Set(
    projects.map((project) => String(project._id))
  );

  return teams
    .filter((team) => eligibleProjectIds.has(String(team.project)))
    .map((team) => {
      const consent = teamShowcaseConsent(team);
      const memberNames = (team.members || [])
        .filter((member) => consent.nameAllowed(String(member._id)))
        .map((member) => member.name)
        .filter((name): name is string => Boolean(name));
      const project: ResolvedGroupShowcaseProject = {
        title: team.projectName || "",
        description: team.projectDescription || "",
        imageUrl: team.coverImage || null,
        liveUrl: team.links?.website || "",
        githubUrl: team.links?.github || "",
        figmaUrl: team.links?.figma || "",
        memberNames,
        showcaseUrl: `/showcase/${team._id}`,
      };
      return { teamId: String(team._id), ...project };
    });
}
