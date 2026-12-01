"use server";

import { GroupProject } from "models/groupProject";
import { Team } from "models/team";
import {
  ActionResult,
  ErrorMessages,
  failure,
  handleActionError,
  successNoData,
  invalidInput,
} from "utils/errors";
import { isTeacher, requireSession, isTeamMember } from "./helpers";
import { deleteReplacedImages } from "../blobCleanup";
import {
  UpdateTeamHubSchema,
  type UpdateTeamHubData,
} from "./updateTeamHubSchema";

export async function updateTeamHub(
  data: UpdateTeamHubData
): Promise<ActionResult<void>> {
  const session = await requireSession();
  if (!session) return failure(ErrorMessages.NOT_LOGGED_IN);

  const validated = UpdateTeamHubSchema.safeParse(data);
  if (!validated.success) {
    return invalidInput(validated.error);
  }
  const { teamId, ...updates } = validated.data;

  try {
    const team = await Team.findById(teamId);
    if (!team) return failure(ErrorMessages.NOT_FOUND("Team"));

    if (!isTeacher(session)) {
      const isMember = isTeamMember(team, session.user.id);
      if (!isMember) return failure(ErrorMessages.NOT_AUTHORIZED);

      const project = await GroupProject.findById(team.project);
      if (!project || project.status === "archived") {
        return failure("This project is completed and can no longer be edited");
      }
    }

    const previousImages = [team.coverImage, team.teamPhoto, team.logo];

    // An image field that was not sent is left alone — set() with undefined
    // would unset it.
    const changes = Object.fromEntries(
      Object.entries(updates).filter(([, value]) => value !== undefined)
    );
    team.set(changes);
    await team.save();

    // Whatever the save just superseded is now unreachable — drop it from the
    // store rather than paying to keep every version a team ever uploaded.
    await deleteReplacedImages(previousImages, [
      team.coverImage,
      team.teamPhoto,
      team.logo,
    ]);

    return successNoData("Team hub saved");
  } catch (error) {
    return handleActionError(
      "updateTeamHub",
      error,
      ErrorMessages.FAILED_TO_UPDATE("team hub")
    );
  }
}
