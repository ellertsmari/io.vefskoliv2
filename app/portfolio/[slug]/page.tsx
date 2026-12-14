import type { Metadata } from "next";
import { PortfolioView } from "app/components/portfolio/view/PortfolioView";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getPublicPortfolio } from "serverActions/portfolio/getPublicPortfolio";
import { SITE_NAME } from "constants/site";
import { portfolioDescription } from "utils/portfolio/portfolioDescription";

type Params = Promise<{ slug: string }>;

// The page depends on who is looking (hidden portfolios), so it's never cached.
export const dynamic = "force-dynamic";

// The metadata and the page need the same portfolio: read it once per request.
const loadPortfolio = cache(async (slug: string) => getPublicPortfolio(slug));

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const portfolio = await loadPortfolio(slug);
  if (!portfolio) return { title: `Portfolio not found · ${SITE_NAME}` };

  const { profile } = portfolio.content;
  // Students want to be found by name, so the name comes first.
  const name = profile.name || "Student";
  const title = `${name} · Portfolio · ${SITE_NAME}`;
  const description = portfolioDescription(portfolio.content);
  const url = `/portfolio/${slug.toLowerCase()}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: `${name} · Portfolio`,
      description,
      url,
      type: "profile",
      siteName: SITE_NAME,
      ...(profile.photoUrl ? { images: [profile.photoUrl] } : {}),
    },
  };
}

export default async function PublicPortfolioPage({ params }: { params: Params }) {
  const { slug } = await params;
  const portfolio = await loadPortfolio(slug);

  // An unknown address, or someone else's hidden portfolio.
  if (!portfolio) notFound();

  return <PortfolioView portfolio={portfolio} sharePath={`/portfolio/${slug.toLowerCase()}`} />;
}
