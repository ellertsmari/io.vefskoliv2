import { SITE_NAME } from "constants/site";
import type { PortfolioContent } from "types/portfolioTypes";

// Search engines show about 155 characters of a description.
const DESCRIPTION_LENGTH = 155;

/** The page description: the headline and the start of the bio, cut on a whole word. */
export function portfolioDescription({
  profile,
}: Pick<PortfolioContent, "profile">): string {
  const text = [profile.headline, profile.about]
    .map((part) => part.trim().replace(/\s+/g, " "))
    .filter(Boolean)
    .join(". ");

  if (!text) return `${profile.name || "A student"}'s portfolio at ${SITE_NAME}.`;
  if (text.length <= DESCRIPTION_LENGTH) return text;

  const cut = text.slice(0, DESCRIPTION_LENGTH - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")) || cut}…`;
}
