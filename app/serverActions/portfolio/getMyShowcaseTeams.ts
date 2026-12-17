"use server";

import { z } from "zod";
import { auth } from "../../../auth";
import { getEligibleShowcaseTeams } from "./showcaseTeams";
import type { GroupShowcaseProjectOption } from "types/portfolioTypes";
import {
  type ActionResult,
  ErrorMessages,
  failure,
  handleActionError,
  invalidInput,
  success,
} from "utils/errors";
import { Types } from "mongoose";

const TeamIdsSchema = z.array(
  z.string().refine((id) => Types.ObjectId.isValid(id))
);

export async function getMyShowcaseTeams(
  teamIds?: string[]
): Promise<ActionResult<GroupShowcaseProjectOption[]>> {
  const session = await auth();
  const studentId = session?.user?.id;

  if (!studentId) {
    return failure(ErrorMessages.NOT_LOGGED_IN);
  }
  if (!Types.ObjectId.isValid(studentId)) {
    return failure(ErrorMessages.NOT_AUTHORIZED);
  }

  if (teamIds !== undefined) {
    const validated = TeamIdsSchema.safeParse(teamIds);
    if (!validated.success) return invalidInput(validated.error);
  }

  try {
    return success(await getEligibleShowcaseTeams(studentId, teamIds));
  } catch (error) {
    return handleActionError(
      "getMyShowcaseTeams",
      error,
      ErrorMessages.FAILED_TO_FETCH("your group projects")
    );
  }
}
