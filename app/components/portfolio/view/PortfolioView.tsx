"use client";

import { useState } from "react";
import type {
  GuideReturnResolutionStatus,
  PublicPortfolio,
} from "types/portfolioTypes";
import { Header, type PortfolioTab } from "./Header";
import { Container, Main, Page } from "./Style";
import { Hero } from "./Hero";
import { Works } from "./Works";
import { Footer } from "./Footer";
import { About } from "./About";
import { themeVariables } from "./themes";
import { portfolioMono, portfolioSans, portfolioSerif } from "./fonts";

type Props = {
  portfolio: PublicPortfolio;
  onReorderProjects?: (draggedId: string, targetId: string) => void;
  guideReturnResolution?: GuideReturnResolutionStatus;
  showcaseProjectResolution?: GuideReturnResolutionStatus;
  /* Only the public page passes it; the builder preview has no public link yet. */
  sharePath?: string;
};

export const PortfolioView = ({
  portfolio,
  sharePath,
  onReorderProjects,
  guideReturnResolution,
  showcaseProjectResolution,
}: Props) => {
  const [activeTab, setActiveTab] = useState<PortfolioTab>("work");
  const scrollToContact = () => {
    document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <Page
      className={`${portfolioMono.variable} ${portfolioSans.variable} ${portfolioSerif.variable}`}
      style={themeVariables(portfolio.content.theme, portfolio.content.accentColor)}
    >
      <Header
        portfolio={portfolio}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onContactClick={scrollToContact}
      />
      <Main>
        <Container>
          <Hero
            profile={portfolio.content.profile}
            availability={portfolio.content.availability}
            showPhoto={activeTab === "about"}
          />
          {activeTab === "work" ? (
            <Works
              projects={portfolio.content.projects}
              resolvedReturns={portfolio.resolvedReturns}
              resolvedShowcaseProjects={portfolio.resolvedShowcaseProjects}
              onReorderProjects={onReorderProjects}
              guideReturnResolution={guideReturnResolution}
              showcaseProjectResolution={showcaseProjectResolution}
            />
          ) : (
            <About
              profile={portfolio.content.profile}
              availability={portfolio.content.availability}
            />
          )}
        </Container>
      </Main>
      <Footer portfolio={portfolio} sharePath={sharePath} />
    </Page>
  );
};