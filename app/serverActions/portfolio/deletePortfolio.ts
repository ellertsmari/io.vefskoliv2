"use server";

import { Types } from "mongoose";
import { Portfolio } from "models/portfolio";
import { requireSession } from "serverActions/groups/helpers";
import { type ActionResult, ErrorMessages, failure, handleActionError, successNoData } from "utils/errors";

export async function deletePortfolio(): Promise<ActionResult> {
  try {
    const session = await requireSession();
    if (!session?.user?.id) return failure(ErrorMessages.NOT_LOGGED_IN);
    if (!Types.ObjectId.isValid(session.user.id)) return failure(ErrorMessages.NOT_AUTHORIZED);
    await Portfolio.deleteOne({ studentId: new Types.ObjectId(session.user.id) });
    return successNoData();
  } catch (error) {
    return handleActionError("deletePortfolio", error, ErrorMessages.FAILED_TO_DELETE("portfolio"));
  }
}
