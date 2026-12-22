import { User, type UserDocument } from "models/user";

/** The one spelling an email address is stored under from now on. */
export const normalizeEmail = (email: string): string =>
  email.trim().toLowerCase();

/**
 * The account behind an email address, however it is capitalised.
 *
 * Phones like to capitalise the first letter, and accounts from before
 * sign-up lowercased addresses may be stored with capitals. So: the address as
 * typed, then its lowercase form, then any stored spelling that differs only in
 * case. If several old accounts match only that loosely there is no telling
 * which one is meant, so none is returned.
 */
export async function findUserByEmail(
  email: string,
  { withPassword = false }: { withPassword?: boolean } = {}
): Promise<UserDocument | null> {
  const address = email.trim();
  const select = withPassword ? "+password" : "";

  for (const spelling of new Set([address, normalizeEmail(address)])) {
    const user = await User.findOne({ email: spelling })
      .select(select)
      .exec();
    if (user) return user as UserDocument;
  }

  // Strength 2 ignores case but still tells "a" from "á".
  const matches = await User.find({ email: address })
    .collation({ locale: "en", strength: 2 })
    .limit(2)
    .select(select)
    .exec();
  return matches.length === 1 ? (matches[0] as UserDocument) : null;
}
