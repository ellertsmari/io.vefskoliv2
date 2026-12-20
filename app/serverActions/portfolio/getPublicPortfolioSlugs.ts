// Deliberately not "use server": read by the sitemap only,
// an action would let any browser call it directly.
import { Portfolio } from "models/portfolio";

export type PublicPortfolioSlug = { slug: string; updatedAt: string };

/**
 * The addresses of all public portfolios, for the sitemap.
 * Hidden portfolios are left out: only their owner may see them.
 */
export async function getPublicPortfolioSlugs(): Promise<PublicPortfolioSlug[]> {
  try {
    const portfolios = await Portfolio.find({ visibility: "public" })
      .select("slug updatedAt")
      .sort({ slug: 1 })
      .lean<{ slug: string; updatedAt: Date }[]>();

    return portfolios.map(({ slug, updatedAt }) => ({
      slug,
      updatedAt: updatedAt.toISOString(),
    }));
  } catch (error) {
    // A broken database must not take the whole sitemap down.
    console.error("[getPublicPortfolioSlugs]", error);
    return [];
  }
}
