import bcrypt from "bcrypt";
import type { UserDocument } from "models/user";
import { consume, isLimited, rateLimitKey, reset } from "utils/rateLimit";
import { findUserByEmail } from "./findUserByEmail";
import { PendingApprovalError, RateLimitedError } from "./authErrors";

/**
 * How many failed sign-ins are tolerated before an address or a connection
 * has to wait out the window. Per-address stops a guessing run against one
 * account; per-connection stops one machine spraying many accounts. Both
 * count failures only, so a classroom behind one NAT signing in together
 * never trips it.
 */
export const LOGIN_LIMITS = {
  perEmail: { limit: 10, windowSeconds: 15 * 60 },
  perIp: { limit: 30, windowSeconds: 15 * 60 },
} as const;

async function getUser(email: string): Promise<UserDocument | null> {
  try {
    // The password hash is `select: false` on the schema; only the credentials
    // `authorize` flow opts in to it for bcrypt comparison.
    return await findUserByEmail(email, { withPassword: true });
  } catch (error) {
    throw new Error("Failed to fetch user.");
  }
}

/**
 * The credentials check behind the sign-in form.
 *
 * Returns the user on success and `null` for anything that should read as
 * "invalid credentials". Throws `RateLimitedError` when the address or the
 * connection has failed too often recently, and `PendingApprovalError` when
 * the password was right but a teacher has not approved the account yet.
 * Order matters: the pending check comes after the password so its message
 * never confirms that an address is registered.
 */
export async function verifyCredentials({
  email,
  password,
  ip,
}: {
  email: string;
  password: string;
  ip: string;
}): Promise<UserDocument | null> {
  const emailKey = rateLimitKey("login:email", email);
  const ipKey = rateLimitKey("login:ip", ip);

  const [byEmail, byIp] = await Promise.all([
    isLimited(emailKey, LOGIN_LIMITS.perEmail.limit),
    isLimited(ipKey, LOGIN_LIMITS.perIp.limit),
  ]);
  if (!byEmail.allowed || !byIp.allowed) throw new RateLimitedError();

  const user = await getUser(email);
  const passwordsMatch = user
    ? await bcrypt.compare(password, user.password)
    : false;

  if (!user || !passwordsMatch) {
    await Promise.all([
      consume(
        emailKey,
        LOGIN_LIMITS.perEmail.limit,
        LOGIN_LIMITS.perEmail.windowSeconds
      ),
      consume(ipKey, LOGIN_LIMITS.perIp.limit, LOGIN_LIMITS.perIp.windowSeconds),
    ]);
    return null;
  }

  // A correct password proves it is the owner; don't hold earlier typos
  // against them. The per-connection counter stays, as it is not theirs alone.
  await reset(emailKey);

  if (user.status === "pending") throw new PendingApprovalError();
  return user;
}
