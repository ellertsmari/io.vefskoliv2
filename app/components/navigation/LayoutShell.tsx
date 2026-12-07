"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

/**
 * Pages that bring their own header and render without the LMS top bar and
 * side menu: the landing page (/) when not logged in, the external judge
 * pages (/judge/<token>, judges have no account), the public project showcase,
 * the full-bleed project briefs, the students' public portfolios and the
 * portfolio builder.
 */
export function isStandalonePath(pathname: string, isLoggedIn: boolean): boolean {
  return (
    (pathname === "/" && !isLoggedIn) ||
    pathname.startsWith("/judge") ||
    pathname.startsWith("/showcase") ||
    pathname.startsWith("/projects") ||
    pathname.startsWith("/portfolio") ||
    pathname.startsWith("/LMS/portfolio")
  );
}

/**
 * Chooses between the standalone page and the LMS layout.
 *
 * This runs in the browser on purpose: the root layout is not rendered again
 * when you follow a link, so a choice made there would keep the LMS header
 * from the page you came from (two logos in the portfolio builder).
 */
export function LayoutShell({
  isLoggedIn,
  standalone,
  withLms,
}: {
  isLoggedIn: boolean;
  standalone: ReactNode;
  withLms: ReactNode;
}) {
  const pathname = usePathname() ?? "";
  return <>{isStandalonePath(pathname, isLoggedIn) ? standalone : withLms}</>;
}
