"use server";

import { auth } from "../../../auth";
import { User } from "models/user";
import { Types } from "mongoose";

export type PortfolioUser = { name: string; avatarUrl: string | null };

/**
 * The signed-in student's name and picture, for the avatar in the builder's
 * top bar. Read from the database, like getPortfolioAvatar, so a new picture
 * shows without signing in again.
 */
export async function getPortfolioUser(): Promise<PortfolioUser | null> {
  try {
    const session = await auth();
    const id = session?.user?.id;
    if (!id || !Types.ObjectId.isValid(id)) return null;

    const user = await User.findById(id)
      .select("name avatarUrl")
      .lean<{ name?: string; avatarUrl?: string } | null>();
    if (!user) return null;

    return { name: user.name ?? "", avatarUrl: user.avatarUrl || null };
  } catch (error) {
    // Only the avatar depends on this: the builder keeps working without it.
    console.error("[getPortfolioUser]", error);
    return null;
  }
}
