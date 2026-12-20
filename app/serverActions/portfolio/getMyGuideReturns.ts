"use server";

import { auth } from "../../../auth";
import { Types } from "mongoose";
import {
  type ActionResult,
  ErrorMessages,
  failure,
  handleActionError,
  success,
} from "utils/errors";
import {
  getStudentGuideReturns,
  type StudentGuideReturn,
} from "./guideReturns";

export async function getMyGuideReturns(
  returnIds?: string[]
): Promise<
  ActionResult<StudentGuideReturn[]>
> {
  const session = await auth();
  const studentId = session?.user?.id;

  if (!studentId) {
    return failure(ErrorMessages.NOT_LOGGED_IN);
  }
  if (!Types.ObjectId.isValid(studentId)) {
    return failure(ErrorMessages.NOT_AUTHORIZED);
  }

  try {
    return success(await getStudentGuideReturns(studentId, returnIds));
  } catch (error) {
    return handleActionError(
      "getMyGuideReturns",
      error,
      ErrorMessages.FAILED_TO_FETCH("your submitted projects")
    );
  }
}
